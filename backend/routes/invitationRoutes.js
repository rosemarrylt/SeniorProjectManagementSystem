
const express = require("express");
const router = express.Router();

const {
  createInvitation,
  getStudentInvitations,
  getProjectInvitations,
  getInvitationByToken,
  acceptInvitationByToken,
  rejectInvitationByToken,
  acceptInvitation,
  rejectInvitation,
  createStaffInvitation,
  getReceivedStaffInvitations,
  respondToStaffInvitation,
} = require("../controllers/invitationController");

const {
  authMiddleware,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// ==========================================
// PUBLIC ROUTE
// ==========================================

// Anyone with a valid invitation token can preview invitation details.
// Keep this route before authMiddleware.
router.get("/token/:token", getInvitationByToken);

// ==========================================
// AUTHENTICATION
// ==========================================

router.use(authMiddleware);

// ==========================================
// CREATE INVITATION
// ==========================================

// Only students can create project invitations.
router.post(
  "/",
  authorizeRoles("student"),
  createInvitation
);

// ==========================================
// GET PROJECT INVITATION HISTORY
// ==========================================

// Get all invitations belonging to a project.
// The controller checks whether the student is the project leader.
router.get(
  "/project/:projectId",
  authorizeRoles("student", "advisor", "committee", "instructor", "admin"),
  getProjectInvitations
);

// ==========================================
// STAFF INVITATIONS
// Keep /received BEFORE /:studentId to avoid treating "received" as an ID.
// ==========================================

router.post(
  "/staff",
  authorizeRoles("student"),
  createStaffInvitation
);

router.get(
  "/received",
  authorizeRoles("advisor", "committee", "instructor"),
  getReceivedStaffInvitations
);

router.patch(
  "/:id/respond",
  authorizeRoles("advisor", "committee", "instructor"),
  respondToStaffInvitation
);

// ==========================================
// GET STUDENT INVITATIONS
// ==========================================

// Get invitations received by a student.
router.get(
  "/:studentId",
  authorizeRoles("student", "advisor", "committee", "instructor", "admin"),
  getStudentInvitations
);

// ==========================================
// ACCEPT / REJECT BY TOKEN
// ==========================================

// Only the invited student can accept or decline.
// The controller verifies the logged-in account.
router.put(
  "/token/:token/accept",
  authorizeRoles("student"),
  acceptInvitationByToken
);

router.put(
  "/token/:token/reject",
  authorizeRoles("student"),
  rejectInvitationByToken
);

// ==========================================
// LEGACY ID-BASED ENDPOINTS
// ==========================================

// Keep these routes for existing frontend screens.
router.put(
  "/:id/accept",
  authorizeRoles("student"),
  acceptInvitation
);

router.put(
  "/:id/reject",
  authorizeRoles("student"),
  rejectInvitation
);

module.exports = router;
