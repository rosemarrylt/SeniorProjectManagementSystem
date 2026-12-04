const mongoose = require("mongoose");
const crypto = require("crypto");
const Invitation = require("../models/Invitation");
const Project = require("../models/Project");
const User = require("../models/User");
const { sendInvitationEmail, sendSubmissionNotificationEmail } = require("../utils/mailer");
const { createNotifications } = require("../utils/createNotifications");
const { hasRole, hasAnyRole } = require("../utils/userRoles");
const { isProjectStructureLocked, lockMessage } = require("../utils/projectStructureLock");
const { EVALUATION_ONLY_PHASES } = require("../config/projectPhases");

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const findInvitationByToken = async (token) => {
  if (typeof token !== "string" || token.length < 20 || token.length > 200) {
    return null;
  }

  return Invitation.findOne({ tokenHash: hashToken(token) })
    .select("+tokenHash")
    .populate("project", "projectNameTH projectNameEN projectType academicYear")
    .populate("invitedBy", "studentId firstName lastName")
    .populate("invitedUser", "studentId firstName lastName email");
};

// ==========================================
// STUDENT MEMBER INVITATION
// ==========================================

const createInvitation = async (req, res) => {
  try {
    const { projectId, invitedUserId } = req.body || {};

    if (
      !mongoose.isValidObjectId(projectId) ||
      !mongoose.isValidObjectId(invitedUserId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project or user ID.",
      });
    }

    const invitedById = req.user._id.toString();
    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    if (project.leader.toString() !== invitedById) {
      return res.status(403).json({
        success: false,
        message: "Only the project leader can invite members.",
      });
    }

    if (await isProjectStructureLocked(project)) {
      return res.status(423).json({ success: false, code: "PROJECT_STRUCTURE_LOCKED", message: lockMessage });
    }

    if (String(project.projectType || "").toLowerCase() !== "group") {
      return res.status(400).json({
        success: false,
        code: "GROUP_PROJECT_REQUIRED",
        message: "Only Group projects can invite additional student members. Upgrade this Individual project to Group first.",
      });
    }

    if (invitedById === invitedUserId) {
      return res.status(400).json({
        success: false,
        message: "You cannot invite yourself.",
      });
    }

    // A student can belong to only one non-terminal project.
    const occupiedProject = await Project.findOne({
      status: { $nin: ["completed", "cancelled", "rejected"] },
      $or: [
        { leader: invitedUserId },
        {
          members: {
            $elemMatch: {
              user: invitedUserId,
              invitationStatus: { $in: ["pending", "accepted"] },
            },
          },
        },
      ],
    });

    if (
      occupiedProject &&
      String(occupiedProject._id) !== String(projectId)
    ) {
      return res.status(409).json({
        success: false,
        code: "STUDENT_ALREADY_ASSIGNED",
        message:
          "This student already has an active project or pending invitation.",
      });
    }

    const invitedUser = await User.findById(invitedUserId);

    if (
      !invitedUser ||
      invitedUser.role !== "student" ||
      !invitedUser.isActive
    ) {
      return res.status(404).json({
        success: false,
        message: "Invited student not found or inactive.",
      });
    }

    const existingMember = project.members.find(
      (m) => m.user.toString() === invitedUserId
    );

    if (existingMember?.invitationStatus === "accepted") {
      return res.status(409).json({
        success: false,
        message: "This student is already a project member.",
      });
    }

    const existingInvitation = await Invitation.findOne({
      project: projectId,
      invitedUser: invitedUserId,
      status: "pending",
    });

    if (existingInvitation) {
      return res.status(409).json({
        success: false,
        message: "An invitation is already pending.",
      });
    }

    const activeMembers = project.members.filter(
      (m) => m.invitationStatus !== "declined"
    );

    if (activeMembers.length >= 5) {
      return res.status(400).json({
        success: false,
        message: "A project can have a maximum of 5 members.",
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");

    const invitation = await Invitation.create({
      project: projectId,
      invitedBy: invitedById,
      invitedUser: invitedUserId,
      status: "pending",
      tokenHash: hashToken(rawToken),
      tokenExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    if (existingMember) {
      existingMember.invitationStatus = "pending";
    } else {
      project.members.push({
        user: invitedUserId,
        role: "member",
        invitationStatus: "pending",
      });
    }

    await project.save();

    const frontendUrl = (
      process.env.FRONTEND_URL || "http://localhost:3000"
    ).replace(/\/$/, "");

    const invitationUrl = `${frontendUrl}/invitation/${rawToken}`;

    let emailSent = false;
    let emailError = null;

    try {
      await sendInvitationEmail({
        to: invitedUser.email,
        invitationType: "student_member",
        projectName: project.projectNameEN || project.projectNameTH,
        projectNameEN: project.projectNameEN,
        projectNameTH: project.projectNameTH,
        inviterName:
          `${req.user.firstName || ""} ${req.user.lastName || ""}`.trim() ||
          "A project leader",
        invitationUrl,
      });

      emailSent = true;
    } catch (error) {
      console.error("Email sending error:", error.message);
      emailError = "Invitation saved, but email could not be sent.";
    }

    await createNotifications({
      recipients: [invitedUserId],
      type: "project_invitation",
      title: "Project Invitation",
      message: `You have been invited to join ${
        project.projectNameEN || project.projectNameTH
      }.`,
      link: "/student/dashboard",
      project: project._id,
      relatedId: invitation._id,
    });

    return res.status(201).json({
      success: true,
      message: emailSent
        ? "Invitation created and email sent successfully."
        : "Invitation created, but email sending failed.",
      emailSent,
      emailError,
      data: {
        _id: invitation._id,
        status: invitation.status,
        tokenExpiresAt: invitation.tokenExpiresAt,
      },
    });
  } catch (error) {
    console.error("Create invitation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create invitation.",
    });
  }
};

// ==========================================
// PUBLIC: READ INVITATION DETAILS
// ==========================================

const getInvitationByToken = async (req, res) => {
  try {
    const invitation = await findInvitationByToken(req.params.token);

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: "Invitation link is invalid.",
      });
    }

    if (
      invitation.tokenExpiresAt <= new Date() &&
      invitation.status === "pending"
    ) {
      return res.status(410).json({
        success: false,
        message: "This invitation link has expired.",
      });
    }

    if (
      !invitation.project ||
      !invitation.invitedBy ||
      !invitation.invitedUser
    ) {
      return res.status(404).json({
        success: false,
        message: "Invitation information is unavailable.",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        status: invitation.status,
        expiresAt: invitation.tokenExpiresAt,
        invitedUserId: invitation.invitedUser._id,
        invitedStudentId: invitation.invitedUser.studentId,
        project: {
          id: invitation.project._id,
          projectCode:
            invitation.project.projectCode ||
            invitation.project.projectId ||
            "",
          projectNameTH: invitation.project.projectNameTH,
          projectNameEN: invitation.project.projectNameEN,
          projectType: invitation.project.projectType,
          academicYear: invitation.project.academicYear,
        },
        inviter: {
          firstName: invitation.invitedBy.firstName,
          lastName: invitation.invitedBy.lastName,
          studentId: invitation.invitedBy.studentId,
        },
      },
    });
  } catch (error) {
    console.error("Get invitation by token error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get invitation.",
    });
  }
};

// ==========================================
// STUDENT ACCEPT / DECLINE BY TOKEN
// ==========================================

const respondToInvitationByToken = async (req, res, status) => {
  try {
    const invitation = await findInvitationByToken(req.params.token);

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: "Invitation link is invalid.",
      });
    }

    if (
      invitation.invitedUser._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "This invitation belongs to another student account.",
      });
    }

    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only the invited student can respond.",
      });
    }

    if (
      invitation.tokenExpiresAt <= new Date() &&
      invitation.status === "pending"
    ) {
      return res.status(410).json({
        success: false,
        message: "This invitation link has expired.",
      });
    }

    if (invitation.status !== "pending") {
      return res.status(409).json({
        success: false,
        message: `This invitation has already been ${invitation.status}.`,
      });
    }

    const project = await Project.findById(invitation.project._id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const member = project.members.find(
      (m) => m.user.toString() === req.user._id.toString()
    );

    if (status === "accepted" && await isProjectStructureLocked(project)) {
      return res.status(423).json({ success: false, code: "PROJECT_STRUCTURE_LOCKED", message: lockMessage });
    }

    if (status === "accepted") {
      const otherProject = await Project.findOne({
        _id: { $ne: project._id },
        status: { $nin: ["completed", "cancelled", "rejected"] },
        $or: [
          { leader: req.user._id },
          {
            members: {
              $elemMatch: {
                user: req.user._id,
                invitationStatus: "accepted",
              },
            },
          },
        ],
      });

      if (otherProject) {
        return res.status(409).json({
          success: false,
          code: "STUDENT_ALREADY_ASSIGNED",
          message:
            "You already belong to another active project. Decline this invitation if you want to keep your current project.",
        });
      }

      if (!member && project.members.length >= 5) {
        return res.status(400).json({
          success: false,
          message: "The project has reached its maximum of 5 members.",
        });
      }

      if (member) {
        member.invitationStatus = "accepted";
      } else {
        project.members.push({
          user: req.user._id,
          role: "member",
          invitationStatus: "accepted",
        });
      }
    } else if (member) {
      member.invitationStatus = "declined";
    }

    invitation.status = status;
    invitation.respondedAt = new Date();

    await project.save();
    await invitation.save();

    await createNotifications({
      recipients: [project.leader],
      type: "team_update",
      title: "Team Member Update",
      message: `${
        req.user.firstName || "A student"
      } ${status === "accepted" ? "accepted" : "declined"} your project invitation.`,
      link: "/student/project/" + project._id,
      project: project._id,
      relatedId: invitation._id,
    });

    return res.status(200).json({
      success: true,
      message:
        status === "accepted"
          ? "Invitation accepted successfully."
          : "Invitation declined successfully.",
      data: {
        status: invitation.status,
        respondedAt: invitation.respondedAt,
      },
    });
  } catch (error) {
    console.error("Respond to invitation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to respond to invitation.",
    });
  }
};

const acceptInvitationByToken = (req, res) =>
  respondToInvitationByToken(req, res, "accepted");

const rejectInvitationByToken = (req, res) =>
  respondToInvitationByToken(req, res, "declined");

// ==========================================
// GET PROJECT INVITATIONS
// ==========================================

const getProjectInvitations = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const project = await Project.findById(req.params.projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    if (
      req.user.role === "student" &&
      String(project.leader) !== String(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: "Only the project leader can view this invitation list.",
      });
    }

    const invitations = await Invitation.find({
      project: project._id,
    })
      .populate("invitedUser", "studentId firstName lastName email")
      .populate("invitedBy", "studentId firstName lastName email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: invitations.length,
      data: invitations,
    });
  } catch (error) {
    console.error("Get project invitations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get project invitations.",
    });
  }
};

// ==========================================
// GET STUDENT INVITATIONS
// ==========================================

const getStudentInvitations = async (req, res) => {
  try {
    const { studentId } = req.params;

    if (!mongoose.isValidObjectId(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID.",
      });
    }

    if (
      req.user.role === "student" &&
      req.user._id.toString() !== studentId
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot view another student's invitations.",
      });
    }

    const invitations = await Invitation.find({
      invitedUser: studentId,
    })
      .populate(
        "project",
        "projectNameTH projectNameEN projectType academicYear"
      )
      .populate("invitedBy", "studentId firstName lastName email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: invitations.length,
      data: invitations,
    });
  } catch (error) {
    console.error("Get invitations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get invitations.",
    });
  }
};

// ==========================================
// LEGACY ID-BASED STUDENT RESPONSE
// ==========================================

const respondById = async (req, res, status) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid invitation ID.",
      });
    }

    const invitation = await Invitation.findById(req.params.id);

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: "Invitation not found.",
      });
    }

    if (
      invitation.invitedUser.toString() !== req.user._id.toString() ||
      req.user.role !== "student"
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not the invited student.",
      });
    }

    if (invitation.status !== "pending") {
      return res.status(409).json({
        success: false,
        message: "This invitation has already been responded to.",
      });
    }

    const project = await Project.findById(invitation.project);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const member = project.members.find(
      (m) => m.user.toString() === invitation.invitedUser.toString()
    );

    if (status === "accepted" && await isProjectStructureLocked(project)) {
      return res.status(423).json({ success: false, code: "PROJECT_STRUCTURE_LOCKED", message: lockMessage });
    }

    if (status === "accepted") {
      if (!member && project.members.length >= 5) {
        return res.status(400).json({
          success: false,
          message: "The project has reached its maximum of 5 members.",
        });
      }

      if (member) {
        member.invitationStatus = "accepted";
      } else {
        project.members.push({
          user: invitation.invitedUser,
          role: "member",
          invitationStatus: "accepted",
        });
      }
    } else if (member) {
      member.invitationStatus = "declined";
    }

    invitation.status = status;
    invitation.respondedAt = new Date();

    await project.save();
    await invitation.save();

    await createNotifications({
      recipients: [project.leader],
      type: "team_update",
      title: "Team Member Update",
      message: `${
        req.user.firstName || "A student"
      } ${status === "accepted" ? "accepted" : "declined"} your project invitation.`,
      link: "/student/project/" + project._id,
      project: project._id,
      relatedId: invitation._id,
    });

    return res.status(200).json({
      success: true,
      message: `Invitation ${status}.`,
      data: invitation,
    });
  } catch (error) {
    console.error("Respond by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to respond to invitation.",
    });
  }
};

const acceptInvitation = (req, res) =>
  respondById(req, res, "accepted");

const rejectInvitation = (req, res) =>
  respondById(req, res, "declined");

// ==========================================
// STAFF INVITATIONS
// ADVISOR / CO-ADVISOR / COMMITTEE
// ==========================================

// Student project leader sends an invitation to a staff member.
const createStaffInvitation = async (req, res) => {
  try {
    const { projectId, invitedUserId, invitedRole } = req.body || {};

    const allowedInvitedRoles = [
      "advisor",
      "coAdvisor",
      "committee",
    ];

    if (
      !mongoose.isValidObjectId(projectId) ||
      !mongoose.isValidObjectId(invitedUserId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project or invited user ID.",
      });
    }

    if (!allowedInvitedRoles.includes(invitedRole)) {
      return res.status(400).json({
        success: false,
        message:
          "invitedRole must be advisor, coAdvisor, or committee.",
      });
    }

    const project = await Project.findById(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    if (String(project.leader) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message:
          "Only the project leader can invite an advisor or committee member.",
      });
    }

    if (await isProjectStructureLocked(project)) {
      return res.status(423).json({ success: false, code: "PROJECT_STRUCTURE_LOCKED", message: lockMessage });
    }

    const invitedUser = await User.findById(invitedUserId);

    if (!invitedUser || !invitedUser.isActive) {
      return res.status(404).json({
        success: false,
        message: "Invited staff account not found or inactive.",
      });
    }

    const expectedUserRole =
      invitedRole === "committee" ? "committee" : "advisor";

    if (!hasRole(invitedUser, expectedUserRole)) {
      return res.status(400).json({
        success: false,
        message: `The selected account must have the ${expectedUserRole} permission.`,
      });
    }

    if (String(invitedUser._id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: "You cannot invite yourself.",
      });
    }

    // Prevent duplicate assignment.
    const alreadyAssigned =
      (invitedRole === "advisor" &&
        String(project.advisor || "") === String(invitedUser._id)) ||
      (invitedRole === "coAdvisor" &&
        String(project.coAdvisor || "") === String(invitedUser._id)) ||
      (invitedRole === "committee" &&
        project.committee.some(
          (id) => String(id) === String(invitedUser._id)
        ));

    if (alreadyAssigned) {
      return res.status(409).json({
        success: false,
        message: "This staff member is already assigned to this project.",
      });
    }

    if (invitedRole === "advisor" && project.advisor) {
      return res.status(409).json({
        success: false,
        message: "An advisor has already been assigned to this project.",
      });
    }

    if (invitedRole === "coAdvisor" && project.coAdvisor) {
      return res.status(409).json({
        success: false,
        message: "A co-advisor has already been assigned to this project.",
      });
    }

    if (
      invitedRole === "committee" &&
      project.committee.length >= 2
    ) {
      return res.status(400).json({
        success: false,
        message: "A project can have a maximum of 2 committee members.",
      });
    }

    const existingPending = await Invitation.findOne({
      project: project._id,
      invitedUser: invitedUser._id,
      invitationType: "staff_assignment",
      invitedRole,
      status: "pending",
    });

    if (existingPending) {
      return res.status(409).json({
        success: false,
        message: "An invitation for this role is already pending.",
      });
    }

    // Reserve each single-seat role while an invitation is pending.
    if (invitedRole === "advisor" || invitedRole === "coAdvisor") {
      const rolePending = await Invitation.findOne({
        project: project._id,
        invitationType: "staff_assignment",
        invitedRole,
        status: "pending",
      });
      if (rolePending) {
        return res.status(409).json({
          success: false,
          message: `A ${invitedRole} invitation is already pending.`,
        });
      }
    }

    // Committee capacity includes accepted members and pending invitations.
    if (invitedRole === "committee") {
      const pendingCommitteeCount = await Invitation.countDocuments({
        project: project._id,
        invitationType: "staff_assignment",
        invitedRole: "committee",
        status: "pending",
      });
      if (project.committee.length + pendingCommitteeCount >= 2) {
        return res.status(409).json({
          success: false,
          message: "The project has reached the maximum of 2 committee members, including pending invitations.",
        });
      }
    }

    const rawToken = crypto.randomBytes(32).toString("hex");

    const invitation = await Invitation.create({
      project: project._id,
      invitedBy: req.user._id,
      invitedUser: invitedUser._id,
      invitationType: "staff_assignment",
      invitedRole,
      status: "pending",
      tokenHash: hashToken(rawToken),
      tokenExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const frontendUrl = (
      process.env.FRONTEND_URL || "http://localhost:3000"
    ).replace(/\/$/, "");

    const invitationUrl = `${frontendUrl}/instructor/invitations`;

    let emailSent = false;
    let emailError = null;

    try {
      await sendInvitationEmail({
        to: invitedUser.email,
        invitationType: "staff_assignment",
        invitedRole,
        projectName: project.projectNameEN || project.projectNameTH,
        projectNameEN: project.projectNameEN,
        projectNameTH: project.projectNameTH,
        inviterName:
          `${req.user.firstName || ""} ${req.user.lastName || ""}`.trim() ||
          "A student",
        invitationUrl,
      });

      emailSent = true;
    } catch (error) {
      console.error("Staff invitation email error:", error.message);
      emailError = "Invitation saved, but email could not be sent.";
    }

    await createNotifications({
      recipients: [invitedUser._id],
      type: "project_invitation",
      title: "Project Assignment Invitation",
      message: `You have been invited as ${invitedRole} for ${
        project.projectNameEN || project.projectNameTH
      }.`,
      link: "/instructor/invitations",
      project: project._id,
      relatedId: invitation._id,
    });

    return res.status(201).json({
      success: true,
      message: "Staff invitation created.",
      emailSent,
      emailError,
      data: invitation,
    });
  } catch (error) {
    console.error("Create staff invitation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create staff invitation.",
    });
  }
};

// ==========================================
// GET RECEIVED STAFF INVITATIONS
// ==========================================

const getReceivedStaffInvitations = async (req, res) => {
  try {
    if (!hasAnyRole(req.user, ["advisor", "committee", "instructor"])) {
      return res.status(403).json({
        success: false,
        message: "Staff account required.",
      });
    }

    const invitations = await Invitation.find({
      invitedUser: req.user._id,
      invitationType: "staff_assignment",
    })
      .populate(
        "project",
        "projectNameTH projectNameEN description projectType academicYear degreeProgram program major department members"
      )
      .populate(
        "invitedBy",
        "studentId firstName lastName email degreeProgram program major department"
      )
      .populate("invitedUser", "studentId firstName lastName email role roles")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: invitations.length,
      data: invitations,
    });
  } catch (error) {
    console.error("Get received staff invitations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get received invitations.",
    });
  }
};

// ==========================================
// STAFF ACCEPT / DECLINE INVITATION
// ==========================================


const PHASE_LABELS = {
  proposal: "Proposal",
  progress1: "Progress 1",
  progress2: "Progress 2",
  progress3: "Progress 3",
  finalPresentation: "Final Presentation",
  finalDocumentation: "Final Documentation",
};

// When a staff member accepts a project AFTER the students already submitted,
// nobody was notified at submission time (the project had no evaluator yet).
// Tell the newly assigned evaluator about every submission still waiting for review.
// Never throws: a notification problem must not break accepting an invitation.
const notifyNewEvaluatorOfPendingSubmissions = async ({ project, user, invitedRole }) => {
  try {
    const isCommittee = invitedRole === "committee";
    const pending = (project.submissions || []).filter((submission) => {
      if (submission.status !== "pending") return false;
      // Evaluation-only phases are placeholders opened by the advisor, not student work.
      if (EVALUATION_ONLY_PHASES.has(submission.phase)) return false;
      // Committee members only evaluate Proposal and Final Presentation.
      if (isCommittee && !["proposal", "finalPresentation"].includes(submission.phase)) return false;
      return true;
    });

    if (!pending.length) return;

    const evaluator = await User.findById(user._id)
      .select("firstName lastName email isActive")
      .lean();
    const projectName = project.projectNameEN || project.projectNameTH;

    for (const submission of pending) {
      const label = PHASE_LABELS[submission.phase] || submission.phase;
      const latest = (submission.versions || []).find(
        (item) => item.version === submission.currentVersion
      );

      await createNotifications({
        recipients: [user._id],
        type: "evaluation_request",
        title: "Submission Waiting for Evaluation",
        message: `${label} for ${projectName} was submitted before you joined and is waiting for your review.`,
        link: "/instructor/evaluate",
        project: project._id,
        relatedId: submission._id,
      });

      if (evaluator && evaluator.isActive !== false && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(evaluator.email || "").trim())) {
        try {
          await sendSubmissionNotificationEmail({
            recipients: [evaluator],
            projectName,
            phaseName: label,
            submittedAt: latest?.submittedAt || new Date(),
            projectId: project._id.toString(),
            submissionId: submission._id.toString(),
          });
        } catch (emailError) {
          console.error("[Staff Accept] Pending-submission email failed:", emailError.message);
        }
      }
    }
  } catch (error) {
    console.error("[Staff Accept] Pending-submission notification failed:", error.message);
  }
};

const respondToStaffInvitation = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid invitation ID.",
      });
    }

    if (!["accepted", "declined"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "status must be accepted or declined.",
      });
    }

    if (!hasAnyRole(req.user, ["advisor", "committee", "instructor"])) {
      return res.status(403).json({
        success: false,
        message: "Staff account required.",
      });
    }

    const invitation = await Invitation.findOne({
      _id: id,
      invitationType: "staff_assignment",
    });

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: "Staff invitation not found.",
      });
    }

    if (String(invitation.invitedUser) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "This invitation belongs to another account.",
      });
    }

    if (invitation.status !== "pending") {
      return res.status(409).json({
        success: false,
        message: `This invitation has already been ${invitation.status}.`,
      });
    }

    if (invitation.tokenExpiresAt <= new Date()) {
      return res.status(410).json({
        success: false,
        message: "This invitation has expired.",
      });
    }

    const expectedRole =
      invitation.invitedRole === "committee" ? "committee" : "advisor";

    if (
      !hasRole(req.user, expectedRole) &&
      !hasRole(req.user, "instructor")
    ) {
      return res.status(403).json({
        success: false,
        message: `This invitation requires the ${expectedRole} role.`,
      });
    }

    const project = await Project.findById(invitation.project);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    if (status === "accepted" && await isProjectStructureLocked(project)) {
      return res.status(423).json({ success: false, code: "PROJECT_STRUCTURE_LOCKED", message: lockMessage });
    }

    if (status === "accepted") {
      const userId = String(req.user._id);

      if (invitation.invitedRole === "advisor") {
        if (
          project.advisor &&
          String(project.advisor) !== userId
        ) {
          return res.status(409).json({
            success: false,
            message: "An advisor has already accepted this project.",
          });
        }

        project.advisor = req.user._id;
      } else if (invitation.invitedRole === "coAdvisor") {
        if (
          project.coAdvisor &&
          String(project.coAdvisor) !== userId
        ) {
          return res.status(409).json({
            success: false,
            message: "A co-advisor has already accepted this project.",
          });
        }

        project.coAdvisor = req.user._id;
      } else if (invitation.invitedRole === "committee") {
        const alreadyInCommittee = project.committee.some(
          (memberId) => String(memberId) === userId
        );

        if (
          !alreadyInCommittee &&
          project.committee.length >= 2
        ) {
          return res.status(409).json({
            success: false,
            message:
              "The project already has the maximum number of committee members.",
          });
        }

        if (!alreadyInCommittee) {
          project.committee.push(req.user._id);
        }
      }

      await project.save();
    }

    invitation.status = status;
    invitation.respondedAt = new Date();

    await invitation.save();

    if (status === "accepted") {
      await notifyNewEvaluatorOfPendingSubmissions({
        project,
        user: req.user,
        invitedRole: invitation.invitedRole,
      });
    }

    await createNotifications({
      recipients: [project.leader],
      type: "team_update",
      title: "Staff Invitation Update",
      message: `${
        req.user.firstName || "The invited staff member"
      } ${status} the ${invitation.invitedRole} invitation.`,
      link: `/student/project/${project._id}`,
      project: project._id,
      relatedId: invitation._id,
    });

    return res.status(200).json({
      success: true,
      message:
        status === "accepted"
          ? "Staff invitation accepted."
          : "Staff invitation declined.",
      data: {
        _id: invitation._id,
        status: invitation.status,
        invitedRole: invitation.invitedRole,
        respondedAt: invitation.respondedAt,
      },
    });
  } catch (error) {
    console.error("Respond to staff invitation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to respond to staff invitation.",
    });
  }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
  createInvitation,
  createStaffInvitation,
  getReceivedStaffInvitations,
  respondToStaffInvitation,
  getStudentInvitations,
  getProjectInvitations,
  getInvitationByToken,
  acceptInvitationByToken,
  rejectInvitationByToken,
  acceptInvitation,
  rejectInvitation,
};