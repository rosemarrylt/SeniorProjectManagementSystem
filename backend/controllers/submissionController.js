const mongoose = require("mongoose");
const Project = require("../models/Project");
const { canAccessProject } = require("../utils/projectAccess");
const User = require("../models/User");
const { createNotifications } = require("../utils/createNotifications");
const {
  sendSubmissionNotificationEmail,
  sendEvaluationCompletedEmail,
} = require("../utils/mailer");
const { hasAnyRole } = require("../utils/userRoles");
const { getProjectPhases, EVALUATION_ONLY_PHASES, PDF_PHASES, getPhaseMaxScores } = require("../config/projectPhases");
const { lockProjectStructure } = require("../utils/projectStructureLock");

const fs = require("fs/promises");
const path = require("path");
const { randomUUID } = require("crypto");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

const isValidId = (id) => mongoose.isValidObjectId(id);

const formatSubmissionResponse = (submissionDoc, projectDoc) => {
  const sub = submissionDoc.toObject ? submissionDoc.toObject() : { ...submissionDoc };
  return {
    ...sub,
    project: {
      _id: projectDoc._id,
      projectNameTH: projectDoc.projectNameTH,
      projectNameEN: projectDoc.projectNameEN,
      currentPhase: projectDoc.currentPhase,
    },
  };
};

const populateProjectSubmissions = async (projectId) => {
  return Project.findById(projectId)
    .populate("submissions.versions.submittedBy", "studentId firstName lastName email")
    .populate("submissions.versions.review.reviewedBy", "firstName lastName email")
    .populate("submissions.versions.evaluations.evaluator", "firstName lastName email role");
};

// เช็กเฉพาะ Advisor หลัก และ Committee (ไม่รวม Co-Advisor)
const isPhaseEvaluated = (submission, project) => {
  if (!submission || !project) return false;
  if (submission.status === "approved") return true;

  const currentVersion = (submission.versions || []).find(
    (item) => item.version === submission.currentVersion
  );
  if (!currentVersion) return false;

  const requiredIds = [];
  if (project.advisor) requiredIds.push(project.advisor.toString());

  if (["proposal", "finalPresentation"].includes(submission.phase)) {
    requiredIds.push(
      ...(project.committee || []).map((person) => person.toString())
    );
  }

  const evaluatedIds = new Set(
    (currentVersion.evaluations || []).map(
      (item) => item.evaluator.toString()
    )
  );

  return requiredIds.length > 0 &&
    requiredIds.every((id) => evaluatedIds.has(id));
};

const getStudentRecipients = (project) => [
  project?.leader,
  ...(project?.members || [])
    .filter((member) => !member.invitationStatus || member.invitationStatus === "accepted")
    .map((member) => member.user),
].filter(Boolean);

const getEvaluatorRecipients = (project) => [
  project?.advisor,
  project?.coAdvisor,
  ...(project?.committee || []),
].filter(Boolean);

const phaseDisplayName = (phase) => ({
  proposal: "Proposal",
  progress1: "Progress 1",
  progress2: "Progress 2",
  progress3: "Progress 3",
  finalPresentation: "Final Presentation",
  finalDocumentation: "Final Documentation",
}[phase] || phase);

const reviewerName = (user) => {
  if (user?.email && user.email.includes("@")) {
    return user.email.split("@")[0];
  }
  return `${user?.firstName || "Your evaluator"} ${user?.lastName || ""}`.trim();
};

// Resolve recipients only from users already assigned to this project.
// Do not filter by accountType: valid project staff may use university, mock,
// or test accounts, and the invitation flow already sends to User.email directly.
// Never accept arbitrary email addresses from the client.
const sendProjectEmailSafely = async (action, payload) => {
  const phaseName = payload?.phaseName || "unknown phase";
  const recipientCount = Array.isArray(payload?.recipients)
    ? payload.recipients.length
    : 0;

  try {
    const result = await action(payload);
    const sent = Number(result?.sent || 0);
    const failed = Number(result?.failed || 0);

    console.info("[Project Email] Delivery result:", {
      phase: phaseName,
      recipients: recipientCount,
      sent,
      failed,
    });

    if (sent === 0) {
      console.warn("[Project Email] No email was delivered:", {
        phase: phaseName,
        recipients: recipientCount,
      });
    }
    if (failed > 0) {
      console.warn("[Project Email] Some recipient emails failed:", {
        phase: phaseName,
        sent,
        failed,
      });
    }
    return result;
  } catch (error) {
    console.error("[Project Email] Notification failed:", {
      phase: phaseName,
      recipients: recipientCount,
      code: error.code || null,
      message: error.message,
    });
    return null;
  }
};

const getUsersWithUniversityEmails = async (userIds) => {
  const ids = [...new Set((userIds || []).filter(Boolean).map(String))];
  if (!ids.length) {
    console.warn("[Project Email] No assigned recipient user IDs were found.");
    return [];
  }

  const users = await User.find({
    _id: { $in: ids },
    isActive: { $ne: false },
  })
    .select("firstName lastName email accountType isActive role roles")
    .lean();

  // User schema stores the address in `email`. Keep only syntactically valid
  // addresses; accountType is deliberately not used as a delivery restriction.
  const validUsers = users.filter((user) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(user.email || "").trim())
  );

  console.info("[Project Email] Resolved assigned users:", {
    requested: ids.length,
    found: users.length,
    withValidEmail: validUsers.length,
    accountTypes: [...new Set(users.map((user) => user.accountType || "unspecified"))],
  });

  return validUsers;
};

const notifyEvaluatorsOnSubmission = async ({
  project,
  submission,
  phaseLabel,
  title,
  message,
  submittedAt,
}) => {
  const evaluatorRecipients = getEvaluatorRecipients(project);

  console.info("[Submission Notification] Preparing recipients:", {
    projectId: project._id?.toString(),
    semester: project.semester,
    projectPart: project.projectPart,
    phase: submission.phase,
    advisor: project.advisor ? String(project.advisor) : null,
    coAdvisor: project.coAdvisor ? String(project.coAdvisor) : null,
    committeeCount: Array.isArray(project.committee) ? project.committee.length : 0,
    recipientIdsCount: evaluatorRecipients.length,
  });

  if (!evaluatorRecipients.length) {
    console.warn("[Submission Notification] Skipped: no advisor/coAdvisor/committee assigned on project.", {
      projectId: project._id?.toString(),
      semester: project.semester,
      phase: submission.phase,
    });
    return;
  }

  try {
    await createNotifications({
      recipients: evaluatorRecipients,
      type: "evaluation_request",
      title,
      message,
      link: "/instructor/evaluate",
      project: project._id,
      relatedId: submission._id,
    });
  } catch (err) {
    console.error("[Submission Notification] In-app notification failed:", err.message);
  }

  const evaluatorUsers = await getUsersWithUniversityEmails(evaluatorRecipients);
  if (!evaluatorUsers.length) {
    console.warn("[Submission Notification] Email skipped: no active evaluator users with valid email.", {
      projectId: project._id?.toString(),
      semester: project.semester,
      phase: submission.phase,
    });
    return;
  }

  // Include the actual project group roster and uploaded PDF metadata in the email.
  const studentIds = getStudentRecipients(project).map((item) => String(item));
  const studentUsers = await User.find({
    _id: { $in: studentIds },
    isActive: { $ne: false },
  })
    .select("studentId firstName lastName email")
    .lean();

  const currentVersion = (submission.versions || []).find(
    (item) => item.version === submission.currentVersion
  ) || (submission.versions || []).slice(-1)[0];

  await sendProjectEmailSafely(sendSubmissionNotificationEmail, {
    recipients: evaluatorUsers,
    projectName: project.projectNameEN || project.projectNameTH,
    projectNameTH: project.projectNameTH,
    projectNameEN: project.projectNameEN,
    projectType: project.projectType,
    projectPart: project.projectPart,
    academicYear: project.academicYear,
    semester: project.semester,
    groupMembers: studentUsers.map((user) => ({
      studentId: user.studentId || "-",
      name: `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Unknown",
      email: user.email || "-",
      role: String(user._id) === String(project.leader) ? "Group Leader" : "Member",
    })),
    fileName: currentVersion?.file?.fileName || "",
    fileSize: currentVersion?.file?.size || 0,
    submissionTitle: currentVersion?.title || "",
    description: currentVersion?.description || "",
    phaseName: phaseLabel,
    submittedAt: submittedAt || new Date(),
    projectId: project._id.toString(),
    submissionId: submission._id.toString(),
  });
};

const savePDF = async (file) => {
  if (!file || !file.buffer) {
    throw new Error("Please upload a PDF file.");
  }

  const signature = file.buffer.subarray(0, 5).toString();

  if (
    file.mimetype !== "application/pdf" ||
    path.extname(file.originalname).toLowerCase() !== ".pdf" ||
    signature !== "%PDF-"
  ) {
    throw new Error("Invalid PDF file.");
  }

  const uploadDir = path.join(__dirname, "..", "uploads");
  await fs.mkdir(uploadDir, { recursive: true });

  const storedFileName = `${randomUUID()}.pdf`;
  const filePath = path.join(uploadDir, storedFileName);

  await fs.writeFile(filePath, file.buffer);

  return {
    fileName: file.originalname,
    fileUrl: `/uploads/${storedFileName}`,
    mimeType: "application/pdf",
    size: file.size,
  };
};

const deletePDF = async (fileUrl) => {
  if (!fileUrl || !fileUrl.startsWith("/uploads/")) {
    return;
  }

  const fileName = path.basename(fileUrl);
  const filePath = path.join(__dirname, "..", "uploads", fileName);

  await fs.unlink(filePath).catch(() => {});
};

// ==========================================
// 1. CREATE SUBMISSION
// ==========================================

exports.createSubmission = async (req, res) => {
  let savedFileUrl = null;

  try {
    const {
      projectId,
      phase,
      title,
      description,
    } = req.body || {};

    const requesterId = req.user?._id?.toString();

    if (!projectId || !phase || !title || !requesterId) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields.",
      });
    }

    if (!isValidId(projectId) || !isValidId(requesterId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Project ID or authenticated User ID.",
      });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found." });
    }

    const phaseOrder = getProjectPhases(project);
    if (!phaseOrder.includes(phase)) {
      return res.status(400).json({
        success: false,
        message: "Invalid submission phase.",
      });
    }

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Submission title cannot be empty.",
      });
    }

    const isPresentationLink = phase === "finalPresentation";
    const isPdfPhase = PDF_PHASES.has(phase);
    const isEvaluationOnlyPhase = EVALUATION_ONLY_PHASES.has(phase);

    // อนุญาตให้เฉพาะ Advisor หลักเปิดรายการประเมิน Progress
    if (isEvaluationOnlyPhase) {
      const advisorId = project.advisor ? project.advisor.toString() : "";

      if (advisorId !== requesterId) {
        return res.status(403).json({
          success: false,
          message: "เฉพาะ Advisor หลักของโครงงานเท่านั้นที่สามารถประเมิน Progress ได้",
        });
      }

      const existingEvalSub = (project.submissions || []).find((s) => s.phase === phase);
      if (existingEvalSub) {
        return res.status(200).json({
          success: true,
          message: "Submission record already exists.",
          data: formatSubmissionResponse(existingEvalSub, project),
        });
      }

      project.submissions.push({
        phase,
        currentVersion: 1,
        status: "pending",
        versions: [{
          version: 1,
          title: title.trim() || `${phaseDisplayName(phase)} Evaluation`,
          description: description || "Evaluation-only phase",
          submittedBy: project.leader || req.user._id,
          submittedAt: new Date(),
        }],
      });

      await project.save();
      const createdEvalSub = project.submissions[project.submissions.length - 1];

      return res.status(201).json({
        success: true,
        message: "Evaluation phase initialized successfully.",
        data: formatSubmissionResponse(createdEvalSub, project),
      });
    }

    if (isPdfPhase && !req.file) {
      return res.status(400).json({ success: false, message: "Please upload a PDF file." });
    }
    if (isPresentationLink && !/^https?:\/\//i.test(String(req.body.presentationUrl || ""))) {
      return res.status(400).json({ success: false, message: "กรุณากรอกลิงก์นำเสนอที่ขึ้นต้นด้วย http:// หรือ https://" });
    }

    const phaseIndex = phaseOrder.indexOf(phase);
    if (phaseIndex > 0) {
      const previousPhase = phaseOrder[phaseIndex - 1];
      const previousSubmission = (project.submissions || []).find(
        (s) => s.phase === previousPhase
      );

      // Phase 5 (Final Documentation) only requires Phase 4
      // (Final Presentation) to have been submitted. It must NOT wait
      // for the Phase 4 evaluation to finish.
      if (phase === "finalDocumentation") {
        if (!previousSubmission) {
          return res.status(403).json({
            success: false,
            message: "กรุณาส่ง Final Presentation ก่อนส่ง Final Documentation",
          });
        }
      } else if (!isPhaseEvaluated(previousSubmission, project)) {
        return res.status(403).json({
          success: false,
          message: "ยังไม่สามารถส่ง Phase นี้ได้ กรุณารอให้ Phase ก่อนหน้าได้รับการประเมินครบก่อน",
        });
      }
    }

    const student = await User.findById(requesterId);

    if (!student || student.role !== "student" || !student.isActive) {
      return res.status(404).json({
        success: false,
        message: "Student not found or inactive.",
      });
    }

    if (project.leader?.toString() !== requesterId) {
      return res.status(403).json({
        success: false,
        message: "เฉพาะหัวหน้ากลุ่มเท่านั้นที่สามารถส่งงานหรืออัปเดตงานของกลุ่มได้",
      });
    }

    const existing = (project.submissions || []).find((s) => s.phase === phase);

    if (existing) {
      if (phase === "finalPresentation" && !req.file) {
        const latest = existing.versions.find((item) => item.version === existing.currentVersion);
        if (isPhaseEvaluated(existing, project) || latest?.review?.status === "approved") {
          return res.status(400).json({ success: false, message: "Final Presentation has already been evaluated and completed." });
        }
        const nextVersion = existing.currentVersion + 1;
        existing.versions.push({
          version: nextVersion,
          title: title.trim(),
          description: description || "Final presentation shared link",
          presentationUrl: String(req.body.presentationUrl).trim(),
          submittedBy: requesterId,
          submittedAt: new Date(),
        });
        existing.currentVersion = nextVersion;
        existing.status = "pending";
        await project.save();

        const updatedVersionDoc = existing.versions.find((item) => item.version === nextVersion);
        await notifyEvaluatorsOnSubmission({
          project,
          submission: existing,
          phaseLabel: "Final Presentation (updated link)",
          title: "Presentation Link Updated",
          message: `The Final Presentation link for ${project.projectNameEN || project.projectNameTH} has been updated.`,
          submittedAt: updatedVersionDoc?.submittedAt || new Date(),
        });

        return res.status(201).json({
          success: true,
          message: "อัปเดตลิงก์ Final Presentation เรียบร้อยแล้ว",
          data: formatSubmissionResponse(existing, project),
        });
      }
      return res.status(409).json({
        success: false,
        message: "Submission already exists for this phase. Use the version endpoint.",
      });
    }

    let file = null;
    if (isPdfPhase) {
      file = await savePDF(req.file);
      savedFileUrl = file.fileUrl;
    }

    project.submissions.push({
      phase,
      currentVersion: 1,
      status: "pending",
      versions: [{
        version: 1,
        title: title.trim(),
        description: description || "",
        ...(file ? { file } : {}),
        ...(isPresentationLink ? { presentationUrl: String(req.body.presentationUrl).trim() } : {}),
        submittedBy: requesterId,
        submittedAt: new Date(),
      }],
    });

    await project.save();
    const createdSubmission = project.submissions[project.submissions.length - 1];

    await notifyEvaluatorsOnSubmission({
      project,
      submission: createdSubmission,
      phaseLabel: phaseDisplayName(phase),
      title: "New Submission Received",
      message: `${phaseDisplayName(phase)} has been submitted for ${project.projectNameEN || project.projectNameTH}. Please review it.`,
      submittedAt: createdSubmission.versions?.[0]?.submittedAt || new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "Submission created successfully.",
      data: formatSubmissionResponse(createdSubmission, project),
    });

  } catch (error) {
    console.error("Create submission error:", error);
    await deletePDF(savedFileUrl);

    return res.status(500).json({
      success: false,
      message: "Failed to create submission.",
      error: error.message,
    });
  }
};

// ==========================================
// 2. GET SUBMISSIONS BY PROJECT
// ==========================================

exports.getSubmissionsByProject = async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!isValidId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Project ID.",
      });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found." });
    }
    if (!canAccessProject(req.user, project)) {
      return res.status(403).json({ success: false, message: "You do not have access to this project." });
    }

    let changed = false;
    const phaseOrder = getProjectPhases(project);
    for (const phase of phaseOrder.filter((item) => EVALUATION_ONLY_PHASES.has(item))) {
      const alreadyExists = (project.submissions || []).some((s) => s.phase === phase);
      if (alreadyExists) continue;

      project.submissions.push({
        phase,
        currentVersion: 1,
        status: "pending",
        versions: [{
          version: 1,
          title: `${phaseDisplayName(phase)} Evaluation`,
          description: "Evaluation-only phase",
          submittedBy: project.leader,
          submittedAt: new Date(),
        }],
      });
      changed = true;
    }

    if (changed) {
      await project.save();
    }

    const populatedProject = await populateProjectSubmissions(projectId);
    const submissions = (populatedProject.submissions || [])
      .map((sub) => formatSubmissionResponse(sub, populatedProject))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res.status(200).json({
      success: true,
      count: submissions.length,
      data: submissions,
    });

  } catch (error) {
    console.error("Get project submissions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get submissions.",
    });
  }
};

// ==========================================
// 3. GET SUBMISSION BY ID
// ==========================================

exports.getSubmissionById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Submission ID.",
      });
    }

    const project = await Project.findOne({ "submissions._id": id })
      .populate("submissions.versions.submittedBy", "studentId firstName lastName email")
      .populate("submissions.versions.review.reviewedBy", "firstName lastName email")
      .populate("submissions.versions.evaluations.evaluator", "firstName lastName email role");

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Submission not found.",
      });
    }

    if (!canAccessProject(req.user, project)) {
      return res.status(403).json({ success: false, message: "You do not have access to this submission." });
    }

    const submission = project.submissions.id(id);

    return res.status(200).json({
      success: true,
      data: formatSubmissionResponse(submission, project),
    });

  } catch (error) {
    console.error("Get submission error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get submission.",
    });
  }
};

// ==========================================
// 4. CREATE NEW VERSION
// ==========================================

exports.createNewVersion = async (req, res) => {
  let savedFileUrl = null;

  try {
    const { id } = req.params;
    const { title, description } = req.body || {};
    const submittedBy = req.user?._id?.toString();

    if (!isValidId(id) || !isValidId(submittedBy)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Submission ID or Student ID.",
      });
    }

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title is required.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF file.",
      });
    }

    const project = await Project.findOne({ "submissions._id": id });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Submission not found.",
      });
    }

    const submission = project.submissions.id(id);

    if (!["proposal", "finalDocumentation"].includes(submission.phase)) {
      return res.status(400).json({ success: false, message: "Phase นี้ไม่รองรับการอัปโหลด PDF Version ใหม่" });
    }

    const student = await User.findById(submittedBy);

    if (!student || student.role !== "student" || !student.isActive) {
      return res.status(404).json({
        success: false,
        message: "Student not found or inactive.",
      });
    }

    if (project.leader?.toString() !== submittedBy) {
      return res.status(403).json({
        success: false,
        message: "เฉพาะหัวหน้ากลุ่มเท่านั้นที่สามารถส่ง Version ใหม่ได้",
      });
    }

    const latestVersion = submission.versions.find(
      (v) => v.version === submission.currentVersion
    );

    if (isPhaseEvaluated(submission, project) || latestVersion?.review?.status === "approved") {
      return res.status(400).json({
        success: false,
        message: "This phase has already been evaluated and completed.",
      });
    }

    const file = await savePDF(req.file);
    savedFileUrl = file.fileUrl;

    const nextVersion = submission.currentVersion + 1;

    submission.versions.push({
      version: nextVersion,
      title: title.trim(),
      description: description || "",
      file,
      submittedBy,
      submittedAt: new Date(),
    });

    submission.currentVersion = nextVersion;
    submission.status = "pending";

    await project.save();

    const createdVersionDoc = submission.versions.find((item) => item.version === nextVersion);
    await notifyEvaluatorsOnSubmission({
      project,
      submission,
      phaseLabel: `${phaseDisplayName(submission.phase)} (Version ${nextVersion})`,
      title: "New Submission Version",
      message: `${phaseDisplayName(submission.phase)} has a new version waiting for review.`,
      submittedAt: createdVersionDoc?.submittedAt || new Date(),
    });

    return res.status(201).json({
      success: true,
      message: "New version submitted successfully.",
      data: formatSubmissionResponse(submission, project),
    });

  } catch (error) {
    console.error("Create new version error:", error);
    await deletePDF(savedFileUrl);

    return res.status(500).json({
      success: false,
      message: "Failed to submit new version.",
      error: error.message,
    });
  }
};

// ==========================================
// 5. REVIEW SUBMISSION
// ==========================================

exports.reviewSubmission = async (req, res) => {
  try {
    const { id } = req.params;
    const { version, score, feedback = "" } = req.body || {};

    if (!req.user || !req.user._id) {
      return res.status(401).json({
        success: false,
        message: "กรุณาเข้าสู่ระบบก่อนประเมิน",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Submission ID.",
      });
    }

    const evaluatorId = req.user._id.toString();

    if (!hasAnyRole(req.user, ["advisor", "committee"])) {
      return res.status(403).json({
        success: false,
        message: "เฉพาะ Advisor และ Committee เท่านั้นที่ประเมินได้",
      });
    }

    if (
      version === undefined ||
      !Number.isInteger(Number(version)) ||
      Number(version) < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "กรุณาระบุ Version ให้ถูกต้อง",
      });
    }

    const numericScore = Number(score);

    if (!Number.isFinite(numericScore) || numericScore < 0) {
      return res.status(400).json({
        success: false,
        message: "กรุณากรอกคะแนนที่ถูกต้อง",
      });
    }

    const project = await Project.findOne({ "submissions._id": id });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Submission not found.",
      });
    }

    const submission = project.submissions.id(id);

    if (Number(version) !== submission.currentVersion) {
      return res.status(400).json({
        success: false,
        message: "ประเมินได้เฉพาะเอกสารเวอร์ชันปัจจุบัน",
      });
    }

    const targetVersion = submission.versions.find(
      (item) => item.version === Number(version)
    );

    if (!targetVersion) {
      return res.status(404).json({
        success: false,
        message: "Submission version not found.",
      });
    }

    // ตรวจสอบเฉพาะ Advisor หลัก และ Committee (Co-Advisor ไม่มีสิทธิ์ประเมิน)
    const isAdvisorForProject = project.advisor && project.advisor.toString() === evaluatorId;
    const committeeIds = (project.committee || []).map((person) =>
      person.toString()
    );
    const isCommitteeForProject = committeeIds.includes(evaluatorId);

    if (!isAdvisorForProject && !isCommitteeForProject) {
      return res.status(403).json({
        success: false,
        message: "คุณไม่ได้รับมอบหมายให้ประเมินโครงงานนี้ (Co-Advisor ไม่สามารถให้คะแนนได้)",
      });
    }

    const evaluatorRole = isAdvisorForProject ? "advisor" : "committee";
    const maxScore = getPhaseMaxScores(project, submission.phase, evaluatorRole);

    if (maxScore === null || maxScore === undefined) {
      return res.status(403).json({
        success: false,
        message:
          evaluatorRole === "committee"
            ? "Committee ประเมินได้เฉพาะ Proposal และ Final Presentation"
            : "ไม่พบเกณฑ์คะแนนของ Phase นี้",
      });
    }

    if (numericScore > maxScore) {
      return res.status(400).json({
        success: false,
        message: `คะแนนต้องอยู่ระหว่าง 0 ถึง ${maxScore}`,
      });
    }

    // Determine whether this phase had already been fully evaluated before this save.
    const requiredEvaluatorIdsBeforeSave = [];
    if (project.advisor) requiredEvaluatorIdsBeforeSave.push(project.advisor.toString());
    if (["proposal", "finalPresentation"].includes(submission.phase)) {
      requiredEvaluatorIdsBeforeSave.push(...(project.committee || []).map((person) => person.toString()));
    }
    const evaluatedIdsBeforeSave = new Set(
      targetVersion.evaluations.map((item) => item.evaluator.toString())
    );
    const wasAllEvaluated = requiredEvaluatorIdsBeforeSave.length > 0 &&
      requiredEvaluatorIdsBeforeSave.every((requiredId) => evaluatedIdsBeforeSave.has(requiredId));

    const existingEvaluation = targetVersion.evaluations.find(
      (item) => item.evaluator.toString() === evaluatorId
    );

    if (existingEvaluation) {
      existingEvaluation.score = numericScore;
      existingEvaluation.maxScore = maxScore;
      existingEvaluation.feedback = String(feedback).trim();
      existingEvaluation.evaluatorRole = evaluatorRole;
      existingEvaluation.evaluatedAt = new Date();
    } else {
      targetVersion.evaluations.push({
        evaluator: req.user._id,
        evaluatorRole,
        score: numericScore,
        maxScore,
        feedback: String(feedback).trim(),
        evaluatedAt: new Date(),
      });
    }

    // นับเฉพาะ Advisor หลัก และ Committee (ไม่รอ Co-Advisor)
    const requiredEvaluatorIds = [];
    if (project.advisor) requiredEvaluatorIds.push(project.advisor.toString());

    if (["proposal", "finalPresentation"].includes(submission.phase)) {
      requiredEvaluatorIds.push(
        ...(project.committee || []).map((person) => person.toString())
      );
    }

    const evaluatedIds = new Set(
      targetVersion.evaluations.map((item) => item.evaluator.toString())
    );

    const allEvaluated =
      requiredEvaluatorIds.length > 0 &&
      requiredEvaluatorIds.every((requiredId) => evaluatedIds.has(requiredId));

    submission.status = allEvaluated ? "approved" : "pending";
    targetVersion.review.status = allEvaluated ? "approved" : "pending";
    targetVersion.review.reviewedAt = allEvaluated ? new Date() : null;

    const phaseOrder = getProjectPhases(project);
    const nextPhase = phaseOrder[phaseOrder.indexOf(submission.phase) + 1];

    if (allEvaluated) {
      if (EVALUATION_ONLY_PHASES.has(nextPhase)) {
        const existsNext = project.submissions.some((s) => s.phase === nextPhase);
        if (!existsNext) {
          project.submissions.push({
            phase: nextPhase,
            currentVersion: 1,
            status: "pending",
            versions: [{
              version: 1,
              title: `${phaseDisplayName(nextPhase)} Evaluation`,
              description: "Evaluation-only phase",
              submittedBy: project.leader,
              submittedAt: new Date(),
            }],
          });
        }
      }
      project.currentPhase = nextPhase || submission.phase;
    }

    await project.save();

    await lockProjectStructure(project._id, req.user._id, evaluatorRole);

    if (allEvaluated && EVALUATION_ONLY_PHASES.has(nextPhase)) {
      await createNotifications({
        recipients: [project.advisor],
        type: "evaluation_request",
        title: "New Phase Ready for Evaluation",
        message: `${phaseDisplayName(nextPhase)} is now ready for your evaluation for ${project.projectNameEN || project.projectNameTH}.`,
        link: "/instructor/evaluate",
        project: project._id,
        relatedId: submission._id,
      });
    }

    const populatedProject = await populateProjectSubmissions(project._id);
    const savedSubmission = populatedProject.submissions.id(id);

    const studentRecipients = getStudentRecipients(project);
    await createNotifications({
      recipients: studentRecipients,
      type: allEvaluated ? (nextPhase ? "phase_unlocked" : "evaluation_completed") : "advisor_feedback",
      title: allEvaluated ? (nextPhase ? "Phase Evaluation Completed" : "Project Evaluation Completed") : "Evaluation Updated",
      message: allEvaluated
        ? `${phaseDisplayName(submission.phase)} evaluation is complete. ${nextPhase ? `${phaseDisplayName(nextPhase)} is now unlocked.` : "All project phases have been evaluated."}`
        : `${reviewerName(req.user)} updated the ${phaseDisplayName(submission.phase)} evaluation.`,
      link: "/student/submissions",
      project: project._id,
      relatedId: submission._id,
    });

    // Send one result email per accepted student only when the final required
    // evaluator completes the phase. Later score edits do not resend completion mail.
    if (allEvaluated && !wasAllEvaluated) {
      const studentUsers = await getUsersWithUniversityEmails(studentRecipients);
      await sendProjectEmailSafely(sendEvaluationCompletedEmail, {
        recipients: studentUsers,
        projectName: project.projectNameEN || project.projectNameTH,
        phaseName: phaseDisplayName(submission.phase),
        evaluations: targetVersion.evaluations.map((item) => ({
          evaluatorName: item.evaluator?.firstName
            ? `${item.evaluator.firstName} ${item.evaluator.lastName || ""}`.trim()
            : "Project Evaluator",
          score: item.score,
          maxScore: item.maxScore,
          feedback: item.feedback || "-",
        })),
        projectId: project._id.toString(),
        submissionId: submission._id.toString(),
      });
    }

    return res.status(200).json({
      success: true,
      message: "บันทึกคะแนนเรียบร้อยแล้ว",
      data: formatSubmissionResponse(savedSubmission, populatedProject),
    });
  } catch (error) {
    console.error("Save evaluation error:", error);

    return res.status(500).json({
      success: false,
      message: "ไม่สามารถบันทึกคะแนนได้",
      error: error.message,
    });
  }
};

// ==========================================
// 6. GET SUBMISSION VERSIONS
// ==========================================

exports.getSubmissionVersions = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Submission ID.",
      });
    }

    const project = await Project.findOne({ "submissions._id": id })
      .populate("submissions.versions.submittedBy", "studentId firstName lastName email")
      .populate("submissions.versions.review.reviewedBy", "firstName lastName email");

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Submission not found.",
      });
    }

    if (!canAccessProject(req.user, project)) {
      return res.status(403).json({ success: false, message: "You do not have access to this submission." });
    }

    const submission = project.submissions.id(id);

    return res.status(200).json({
      success: true,
      phase: submission.phase,
      currentVersion: submission.currentVersion,
      count: submission.versions.length,
      data: submission.versions,
    });

  } catch (error) {
    console.error("Get submission versions error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get submission versions.",
    });
  }
};