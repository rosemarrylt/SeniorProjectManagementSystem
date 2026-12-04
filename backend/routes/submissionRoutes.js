const express = require("express");
const router = express.Router();

const submissionController = require("../controllers/submissionController");
const upload = require("../middleware/upload");
const {
  authMiddleware,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// ทุก Route ต้อง Login ก่อน
router.use(authMiddleware);

// Student ส่ง Submission พร้อมไฟล์
router.post(
  "/",
  authorizeRoles("student"),
  upload.single("file"),
  submissionController.createSubmission
);

// ดู Submission ทั้งหมดของ Project
router.get(
  "/project/:projectId",
  authorizeRoles("student", "advisor", "coAdvisor", "committee", "instructor", "admin"),
  submissionController.getSubmissionsByProject
);

// ดู Submission รายการเดียว
router.get(
  "/:id",
  authorizeRoles("student", "advisor", "coAdvisor", "committee", "instructor", "admin"),
  submissionController.getSubmissionById
);

// Student ส่งไฟล์ Version ใหม่
router.post(
  "/:id/versions",
  authorizeRoles("student"),
  upload.single("file"),
  submissionController.createNewVersion
);

// Advisor / Committee ประเมินคะแนนและให้ Feedback
router.put(
  "/:id/review",
  authorizeRoles("advisor", "coAdvisor", "committee"),
  submissionController.reviewSubmission
);

// ดูประวัติ Version
router.get(
  "/:id/versions",
  authorizeRoles("student", "advisor", "coAdvisor", "committee", "instructor", "admin"),
  submissionController.getSubmissionVersions
);

module.exports = router;