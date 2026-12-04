const mongoose = require("mongoose");
const crypto = require("crypto");
const Project = require("../models/Project");
const { projectAccessFilter, canAccessProject } = require("../utils/projectAccess");
const AcademicTerm = require("../models/AcademicTerm");
const DegreeProgram = require("../models/DegreeProgram");
const User = require("../models/User");
const Invitation = require("../models/Invitation");
const { sendInvitationEmail } = require("../utils/mailer");
const { createNotifications } = require("../utils/createNotifications");
const { hasRole } = require("../utils/userRoles");
const { isProjectStructureLocked } = require("../utils/projectStructureLock");

const hashInvitationToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

// ==========================================
// 1. CREATE PROJECT
// ==========================================
const createProject = async (req, res) => {
  try {
    const {
      projectType,
      projectNameTH,
      projectNameEN,
      description,
      academicYear,
      degreeProgram,
      major,
      semester,
      projectPart: requestedProjectPart,
      memberIds = [],
      advisorId,
      coAdvisorId,
      committeeIds = [],
    } = req.body || {};

    // Check required fields
    if (
      !projectType ||
      !projectNameTH ||
      !projectNameEN ||
      !description ||
      !academicYear ||
      !degreeProgram ||
      !major ||
      semester === undefined ||
      semester === null ||
      !req.user?._id
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill in all required fields.",
      });
    }

    // Validate project type
    if (!["group", "individual"].includes(projectType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project type.",
      });
    }

    // Validate arrays
    if (
      !Array.isArray(memberIds) ||
      !Array.isArray(committeeIds)
    ) {
      return res.status(400).json({
        success: false,
        message: "memberIds and committeeIds must be arrays.",
      });
    }

    // Validate academic year
    const year = Number(academicYear);

    if (!Number.isInteger(year) || year < 2000) {
      return res.status(400).json({
        success: false,
        message: "Invalid academic year.",
      });
    }

    // Validate Degree Program and Major against the administrator-managed catalog.
    const normalizedProgramCode = String(degreeProgram).trim().toUpperCase();
    const normalizedMajorCode = String(major).trim().toLowerCase();
    const program = await DegreeProgram.findOne({
      programCode: normalizedProgramCode,
      isActive: true,
    }).lean();

    if (!program) {
      return res.status(400).json({
        success: false,
        message: "The selected degree program is unavailable or inactive.",
      });
    }

    const selectedMajor = (program.majors || []).find(
      (item) => item.majorCode === normalizedMajorCode && item.isActive
    );

    if (!selectedMajor) {
      return res.status(400).json({
        success: false,
        message: "The selected major is not active in this degree program.",
      });
    }

    // Validate semester (1 or 2)
    const semesterNumber = Number(semester);

    if (![1, 2].includes(semesterNumber)) {
      return res.status(400).json({
        success: false,
        message: "Semester must be 1 or 2.",
      });
    }

    // Project Part is controlled by the admin-configured Academic Term.
    // Never trust a client-supplied Part because it can put a project in the wrong workflow.
    const configuredTerm = await AcademicTerm.findOne({
      academicYear: year,
      semester: semesterNumber,
    }).lean();
    if (!configuredTerm || !["part1", "part2"].includes(configuredTerm.projectPart)) {
      return res.status(400).json({
        success: false,
        message: `Project Part is not configured for Academic Year ${year}, Semester ${semesterNumber}. Please contact the administrator.`,
      });
    }
    const projectPart = configuredTerm.projectPart;

    // Validate text fields
    if (
      [projectNameTH, projectNameEN, description].some(
        (value) =>
          typeof value !== "string" || !value.trim()
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Project information cannot be empty.",
      });
    }

    // Validate MongoDB IDs
    const leaderId = req.user._id.toString();

    const allIds = [
      leaderId,
      ...memberIds,
      advisorId,
      coAdvisorId,
      ...committeeIds,
    ].filter(Boolean);

    if (
      allIds.some(
        (id) =>
          typeof id !== "string" ||
          !/^[0-9a-fA-F]{24}$/.test(id)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "One or more user IDs are invalid.",
      });
    }

    // The authenticated student is always the leader.
    if (req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can create projects.",
      });
    }

    // One student may have only one non-terminal project.
    const terminalStatuses = [
      "completed",
      "cancelled",
      "rejected",
    ];

    const existingProject = await Project.findOne({
      status: { $nin: terminalStatuses },
      $or: [
        { leader: req.user._id },
        {
          members: {
            $elemMatch: {
              user: req.user._id,
              invitationStatus: {
                $in: ["pending", "accepted"],
              },
            },
          },
        },
      ],
    });

    if (existingProject) {
      return res.status(409).json({
        success: false,
        code: "ACTIVE_PROJECT_EXISTS",
        message: "You already have an active project or a pending project invitation.",
        projectId: existingProject._id,
      });
    }

    const leader = await User.findById(req.user._id);

    if (
      !leader ||
      leader.role !== "student" ||
      !leader.isActive
    ) {
      return res.status(404).json({
        success: false,
        message: "Project leader not found or inactive.",
      });
    }

    // Prepare unique member IDs
    const uniqueMemberIds = [
      ...new Set(
        [leaderId, ...memberIds].map((id) =>
          id.toLowerCase()
        )
      ),
    ];

    // Validate individual project
    if (
      projectType === "individual" &&
      uniqueMemberIds.length !== 1
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Individual projects cannot have additional members.",
      });
    }

    // Validate group size
    if (
      projectType === "group" &&
      uniqueMemberIds.length > 5
    ) {
      return res.status(400).json({
        success: false,
        message:
          "A group project can have a maximum of 5 members.",
      });
    }

    // Check members
    const users = await User.find({
      _id: { $in: uniqueMemberIds },
      role: "student",
      isActive: true,
    });

    if (users.length !== uniqueMemberIds.length) {
      return res.status(400).json({
        success: false,
        message:
          "One or more members are invalid or inactive.",
      });
    }

    // Prepare member records
    const members = uniqueMemberIds.map((id) => {
      const isLeader =
        id === leaderId.toLowerCase();

      return {
        user: id,
        role: isLeader ? "leader" : "member",
        invitationStatus: isLeader
          ? "accepted"
          : "pending",
      };
    });

    // Validate committee
    const normalizedCommitteeIds = committeeIds.map(
      (id) => id.toLowerCase()
    );

    if (
      new Set(normalizedCommitteeIds).size !==
      normalizedCommitteeIds.length
    ) {
      return res.status(400).json({
        success: false,
        message: "Committee members must be unique.",
      });
    }

    if (committeeIds.length > 2) {
      return res.status(400).json({
        success: false,
        message:
          "A project can have a maximum of 2 committee members.",
      });
    }

    // Validate staff accounts against the exact role selected in the form.
    const staffIds = [...new Set([
      advisorId,
      coAdvisorId,
      ...committeeIds,
    ].filter(Boolean).map((id) => id.toLowerCase()))];

    const staffUsers = staffIds.length
      ? await User.find({
          _id: { $in: staffIds },
          isActive: true,
          $or: [
            { role: { $in: ["advisor", "committee"] } },
            { roles: { $in: ["advisor", "committee"] } },
          ],
        })
      : [];

    if (staffUsers.length !== staffIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more selected staff accounts are invalid or inactive.",
      });
    }

    const rolesOf = (user) => [
      ...new Set([
        ...(Array.isArray(user?.roles) ? user.roles : []),
        user?.role,
      ].filter(Boolean)),
    ];
    const staffById = new Map(staffUsers.map((user) => [String(user._id), user]));

    for (const id of [advisorId, coAdvisorId].filter(Boolean)) {
      if (!rolesOf(staffById.get(id)).includes("advisor")) {
        return res.status(400).json({
          success: false,
          message: "Advisor and Co-Advisor selections must have the Advisor role.",
        });
      }
    }
    for (const id of committeeIds) {
      if (!rolesOf(staffById.get(id)).includes("committee")) {
        return res.status(400).json({
          success: false,
          message: "Committee selections must have the Committee role.",
        });
      }
    }

    // Save project
    const project = await Project.create({
      projectType,
      projectNameTH: projectNameTH.trim(),
      projectNameEN: projectNameEN.trim(),
      description: description.trim(),
      academicYear: year,
      degreeProgram: normalizedProgramCode,
      major: normalizedMajorCode,
      semester: semesterNumber,
      projectPart,
      leader: leaderId,
      members,

      // Staff are NOT assigned immediately.
      advisor: null,
      coAdvisor: null,
      committee: [],

      status: "pending",
      currentPhase: projectPart === "part2" ? "progress1" : "proposal",
    });

    // Create pending invitations for selected staff.
    const staffInvites = [
      ...(advisorId
        ? [{ userId: advisorId, invitedRole: "advisor" }]
        : []),

      ...(coAdvisorId
        ? [{ userId: coAdvisorId, invitedRole: "coAdvisor" }]
        : []),

      ...committeeIds.map((userId) => ({
        userId,
        invitedRole: "committee",
      })),
    ];

    const invitationResults = [];

    for (const staffInvite of staffInvites) {
      const rawToken = crypto.randomBytes(32).toString("hex");

      const staffUser = await User.findById(
        staffInvite.userId
      );

      const staffInvitation = await Invitation.create({
        project: project._id,
        invitedBy: req.user._id,
        invitedUser: staffInvite.userId,
        invitationType: "staff_assignment",
        invitedRole: staffInvite.invitedRole,
        status: "pending",
        tokenHash: hashInvitationToken(rawToken),
        tokenExpiresAt: new Date(
          Date.now() + 7 * 24 * 60 * 60 * 1000
        ),
      });

      invitationResults.push(staffInvitation);

      if (staffUser) {
        try {
          const frontendUrl = (
            process.env.FRONTEND_URL ||
            "http://localhost:3000"
          ).replace(/\/$/, "");

          await sendInvitationEmail({
            to: staffUser.email,
            projectName:
              project.projectNameEN ||
              project.projectNameTH,
            projectNameEN: project.projectNameEN,
            projectNameTH: project.projectNameTH,
            inviterName:
              `${req.user.firstName || ""} ${req.user.lastName || ""}`.trim() ||
              "A student",
            invitationUrl:
              `${frontendUrl}/instructor/invitations`,
          });
        } catch (emailError) {
          console.error(
            "Staff invitation email error:",
            emailError.message
          );
        }

        try {
          await createNotifications({
            recipients: [staffUser._id],
            type: "project_invitation",
            title: "Project Assignment Invitation",
            message: `You have been invited as ${staffInvite.invitedRole} for ${project.projectNameEN || project.projectNameTH}.`,
            link: "/instructor/invitations",
            project: project._id,
            relatedId: staffInvitation._id,
          });
        } catch (notificationError) {
          console.error(
            "Staff invitation notification error:",
            notificationError.message
          );
        }
      }
    }

    return res.status(201).json({
      success: true,
      message:
        "Project created. Staff assignment invitations are pending acceptance.",
      data: project,
      staffInvitations: invitationResults.map((item) => ({
        _id: item._id,
        invitedRole: item.invitedRole,
        status: item.status,
      })),
    });

  } catch (error) {
    console.error("Create project error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create project.",
    });
  }
};

// ==========================================
// 2. GET ALL PROJECTS
// ==========================================
const getProjects = async (req, res) => {
  try {
    const projects = await Project.find(projectAccessFilter(req.user))
      .populate(
        "leader",
        "studentId firstName lastName email department year academicYear semester"
      )
      .populate(
        "members.user",
        "studentId firstName lastName email department year academicYear semester"
      )
      .populate(
        "advisor",
        "firstName lastName email"
      )
      .populate(
        "coAdvisor",
        "firstName lastName email"
      )
      .populate(
        "committee",
        "firstName lastName email"
      )
      .sort({ createdAt: -1 });

    // Backfill the lock flag for legacy projects that already contain saved scores.
    for (const project of projects) {
      await isProjectStructureLocked(project);
    }

    return res.status(200).json({
      success: true,
      count: projects.length,
      data: projects,
    });

  } catch (error) {
    console.error("Get projects error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get projects.",
    });
  }
};

// ==========================================
// 3. GET PROJECT BY ID
// ==========================================
const getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate project ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    const project = await Project.findById(id)
      .populate(
        "leader",
        "studentId firstName lastName email department year academicYear semester"
      )
      .populate(
        "members.user",
        "studentId firstName lastName email department year academicYear semester"
      )
      .populate(
        "advisor",
        "firstName lastName email"
      )
      .populate(
        "coAdvisor",
        "firstName lastName email"
      )
      .populate(
        "committee",
        "firstName lastName email"
      );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    if (!canAccessProject(req.user, project)) {
      return res.status(403).json({
        success: false,
        message: "You do not have access to this project.",
      });
    }

    await isProjectStructureLocked(project);

    return res.status(200).json({
      success: true,
      data: project,
    });

  } catch (error) {
    console.error("Get project by ID error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get project.",
    });
  }
};

// ==========================================
// 4. UPDATE PROJECT
// ==========================================
const updateProject = async (req, res) => {
  try {
    const { id } = req.params;

    // Check authentication
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    // Validate project ID
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID.",
      });
    }

    // Validate request body
    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({
        success: false,
        message: "Request body is required.",
      });
    }

    // Find project
    const project = await Project.findById(id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    // ======================================
    // OBJECT-LEVEL AUTHORIZATION
    // ======================================

    const currentUserId = req.user._id.toString();

    const leaderId = project.leader
      ? project.leader.toString()
      : null;

    const advisorId = project.advisor
      ? project.advisor.toString()
      : null;

    const coAdvisorId = project.coAdvisor
      ? project.coAdvisor.toString()
      : null;

    if (hasRole(req.user, "student")) {
      // Student can edit only their own project
      // when they are the project leader.
      if (leaderId !== currentUserId) {
        return res.status(403).json({
          success: false,
          message:
            "You can only edit projects that you lead.",
        });
      }

    } else if (hasRole(req.user, "advisor")) {
      // Advisor can edit only assigned projects.
      if (
        advisorId !== currentUserId &&
        coAdvisorId !== currentUserId
      ) {
        return res.status(403).json({
          success: false,
          message:
            "You are not assigned to this project.",
        });
      }

    } else {
      // Other roles cannot edit projects.
      return res.status(403).json({
        success: false,
        message:
          "You do not have permission to edit this project.",
      });
    }

    // ======================================
    // VALIDATE EDITABLE FIELDS
    // ======================================

    const allowedFields = [
      "projectNameTH",
      "projectNameEN",
      "description",
      "academicYear",
      "degreeProgram",
      "major",
      "semester",
      "projectType",
    ];

    const receivedFields = Object.keys(req.body);

    if (receivedFields.length === 0) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide at least one field to update.",
      });
    }

    // Reject unsupported fields
    const invalidFields = receivedFields.filter(
      (field) => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        success: false,
        message:
          "Some fields cannot be edited through this API.",
        invalidFields,
      });
    }

    // Validate text fields
    const textFields = [
      "projectNameTH",
      "projectNameEN",
      "description",
    ];

    for (const field of textFields) {
      if (field in req.body) {
        if (
          typeof req.body[field] !== "string" ||
          !req.body[field].trim()
        ) {
          return res.status(400).json({
            success: false,
            message: `${field} cannot be empty.`,
          });
        }

        project[field] = req.body[field].trim();
      }
    }

    // Validate academic year
    if ("academicYear" in req.body) {
      const year = Number(req.body.academicYear);

      if (!Number.isInteger(year) || year < 2000) {
        return res.status(400).json({
          success: false,
          message: "Invalid academic year.",
        });
      }

      project.academicYear = year;
    }

    // Update degree program
    if ("degreeProgram" in req.body) {
      const nextProgramCode = String(req.body.degreeProgram || "").trim().toUpperCase();
      const nextProgram = await DegreeProgram.findOne({ programCode: nextProgramCode, isActive: true }).lean();
      if (!nextProgram) {
        return res.status(400).json({ success: false, message: "The selected degree program is not available." });
      }
      project.degreeProgram = nextProgramCode;
    }

    // Update major against the selected admin-managed Degree Program.
    if ("major" in req.body || "degreeProgram" in req.body) {
      const programCode = String(project.degreeProgram || "").trim().toUpperCase();
      const program = await DegreeProgram.findOne({ programCode, isActive: true }).lean();
      if (!program) {
        return res.status(400).json({ success: false, message: "The selected degree program is not available." });
      }
      project.degreeProgram = programCode;
      const selectedMajor = "major" in req.body ? String(req.body.major || "").trim().toLowerCase() : String(project.major || "").trim().toLowerCase();
      const majorExists = (program.majors || []).some((item) =>
        item.isActive !== false && item.majorCode === selectedMajor
      );
      if (!majorExists) {
        return res.status(400).json({ success: false, message: "The selected major does not belong to the selected degree program." });
      }
      if ("major" in req.body) project.major = selectedMajor;
    }

    // Update Project Part (optional for legacy projects).
    if ("projectPart" in req.body) {
      const nextPart = req.body.projectPart;
      if (nextPart !== null && !["part1", "part2"].includes(nextPart)) {
        return res.status(400).json({ success: false, message: "Invalid project part." });
      }
      project.projectPart = nextPart;
    }

    // Update semester
    if ("semester" in req.body) {
      const semesterNumber = Number(req.body.semester);

      if (![1, 2].includes(semesterNumber)) {
        return res.status(400).json({
          success: false,
          message: "Semester must be 1 or 2.",
        });
      }

      project.semester = semesterNumber;
    }

    // Project type can only move from Individual to Group before the first saved score.
    if ("projectType" in req.body) {
      const requestedType = String(req.body.projectType || "").trim().toLowerCase();
      if (!["individual", "group"].includes(requestedType)) {
        return res.status(400).json({ success: false, message: "Invalid project type." });
      }
      const currentType = String(project.projectType || "").trim().toLowerCase();
      if (requestedType !== currentType) {
        const locked = await isProjectStructureLocked(project);
        if (locked) {
          return res.status(409).json({ success: false, message: "Project type cannot be changed after the first evaluation score is saved." });
        }
        if (currentType === "group" && requestedType === "individual") {
          return res.status(400).json({ success: false, message: "A Group project cannot be changed to Individual." });
        }
        if (!(currentType === "individual" && requestedType === "group")) {
          return res.status(400).json({ success: false, message: "This project type change is not allowed." });
        }
        project.projectType = "group";
      }
    }

    // Save changes
    await project.save();

    return res.status(200).json({
      success: true,
      message: "Project updated successfully.",
      data: project,
    });

  } catch (error) {
    console.error("Update project error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update project.",
    });
  }
};

// Admin emergency override: change project structure only with an auditable reason.
const overrideProjectStructure = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, memberIds, advisorId, coAdvisorId, committeeIds } = req.body || {};
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid project ID." });
    if (typeof reason !== "string" || reason.trim().length < 10) {
      return res.status(400).json({ success: false, message: "กรุณาระบุเหตุผลอย่างน้อย 10 ตัวอักษร" });
    }
    const project = await Project.findById(id);
    if (!project) return res.status(404).json({ success: false, message: "Project not found." });

    const previousStructure = {
      memberIds: (project.members || []).map((m) => String(m.user)),
      advisorId: project.advisor ? String(project.advisor) : null,
      coAdvisorId: project.coAdvisor ? String(project.coAdvisor) : null,
      committeeIds: (project.committee || []).map(String),
    };
    const nextStructure = { ...previousStructure };

    if (memberIds !== undefined) {
      if (!Array.isArray(memberIds) || memberIds.length < 1 || memberIds.length > 5 || !memberIds.every(mongoose.isValidObjectId)) {
        return res.status(400).json({ success: false, message: "memberIds must contain 1–5 valid student IDs." });
      }
      const uniqueIds = [...new Set(memberIds.map(String))];
      if (!uniqueIds.includes(String(project.leader))) return res.status(400).json({ success: false, message: "The project leader must remain a member." });
      const students = await User.find({ _id: { $in: uniqueIds } });
      if (students.length !== uniqueIds.length || students.some((u) => !hasRole(u, "student"))) {
        return res.status(400).json({ success: false, message: "All project members must be valid student accounts." });
      }
      const existing = new Map((project.members || []).map((m) => [String(m.user), m]));
      project.members = uniqueIds.map((userId) => ({
        user: userId,
        role: userId === String(project.leader) ? "leader" : "member",
        invitationStatus: "accepted",
        ...(existing.has(userId) ? { _id: existing.get(userId)._id } : {}),
      }));
      nextStructure.memberIds = uniqueIds;
    }

    if (advisorId !== undefined || coAdvisorId !== undefined || committeeIds !== undefined) {
      const nextAdvisor = advisorId === undefined ? previousStructure.advisorId : (advisorId || null);
      const nextCoAdvisor = coAdvisorId === undefined ? previousStructure.coAdvisorId : (coAdvisorId || null);
      const nextCommittee = committeeIds === undefined ? previousStructure.committeeIds : committeeIds;
      if ((nextAdvisor && !mongoose.isValidObjectId(nextAdvisor)) || (nextCoAdvisor && !mongoose.isValidObjectId(nextCoAdvisor)) || !Array.isArray(nextCommittee) || nextCommittee.length > 2 || !nextCommittee.every(mongoose.isValidObjectId)) {
        return res.status(400).json({ success: false, message: "Invalid advisor, co-advisor, or committee assignment." });
      }
      const staffIds = [...new Set([nextAdvisor, nextCoAdvisor, ...nextCommittee].filter(Boolean).map(String))];
      const staff = staffIds.length ? await User.find({ _id: { $in: staffIds } }) : [];
      if (staff.length !== staffIds.length) return res.status(400).json({ success: false, message: "One or more staff accounts were not found." });
      const staffById = new Map(staff.map((u) => [String(u._id), u]));
      if (nextAdvisor && !hasRole(staffById.get(String(nextAdvisor)), "advisor")) return res.status(400).json({ success: false, message: "Advisor assignment must use an Advisor account." });
      if (nextCoAdvisor && !hasRole(staffById.get(String(nextCoAdvisor)), "advisor")) return res.status(400).json({ success: false, message: "Co-Advisor assignment must use an Advisor account." });
      if (nextCommittee.some((uid) => !hasRole(staffById.get(String(uid)), "committee"))) return res.status(400).json({ success: false, message: "Committee assignments must use Committee accounts." });
      project.advisor = nextAdvisor;
      project.coAdvisor = nextCoAdvisor;
      project.committee = [...new Set(nextCommittee.map(String))];
      nextStructure.advisorId = nextAdvisor ? String(nextAdvisor) : null;
      nextStructure.coAdvisorId = nextCoAdvisor ? String(nextCoAdvisor) : null;
      nextStructure.committeeIds = project.committee;
    }

    project.structureOverrideHistory.push({
      changedBy: req.user._id,
      changedAt: new Date(),
      reason: reason.trim(),
      previousStructure,
      newStructure: nextStructure,
    });
    // An override is a one-time audited operation; the lock remains active afterward.
    project.structureLocked = true;
    await project.save();
    return res.status(200).json({ success: true, message: "Project structure updated through audited Admin override.", data: project });
  } catch (error) {
    console.error("Project structure override error:", error);
    return res.status(500).json({ success: false, message: "Failed to apply project structure override." });
  }
};

// GET THE CURRENT STUDENT'S PROJECT / PENDING INVITATION
const getMyProject = async (req, res) => {
  try {
    if (!req.user || req.user.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Student account required.",
      });
    }

    const project = await Project.findOne({
      status: {
        $nin: ["completed", "cancelled", "rejected"],
      },
      $or: [
        { leader: req.user._id },
        {
          members: {
            $elemMatch: {
              user: req.user._id,
              invitationStatus: {
                $in: ["pending", "accepted"],
              },
            },
          },
        },
      ],
    })
      .populate(
        "leader",
        "studentId firstName lastName email department year academicYear semester"
      )
      .populate(
        "members.user",
        "studentId firstName lastName email department year academicYear semester"
      )
      .populate(
        "advisor",
        "firstName lastName email"
      )
      .populate(
        "coAdvisor",
        "firstName lastName email"
      )
      .populate(
        "committee",
        "firstName lastName email"
      );

    if (!project) {
      return res.status(200).json({
        success: true,
        data: null,
        membershipStatus: null,
      });
    }

    await isProjectStructureLocked(project);

    const member = project.members.find(
      (m) =>
        String(m.user?._id || m.user) ===
        String(req.user._id)
    );

    return res.status(200).json({
      success: true,
      data: project,
      membershipStatus:
        String(project.leader?._id || project.leader) ===
        String(req.user._id)
          ? "leader"
          : member?.invitationStatus || null,
    });

  } catch (error) {
    console.error("Get my project error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get your project.",
    });
  }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================
module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  overrideProjectStructure,
  getMyProject,
};