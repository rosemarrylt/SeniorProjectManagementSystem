const express = require("express");
const router = express.Router();

const {
  getStudents,
  getProjectStaff,
  createStudent,
} = require("../controllers/studentController");
const { authMiddleware, authorizeRoles } = require("../middleware/authMiddleware");

// Active advisor/committee accounts used by the Create Project form.
router.get("/staff", authMiddleware, authorizeRoles("student", "advisor", "committee", "instructor", "admin"), getProjectStaff);

// รายชื่อนักศึกษาใช้ภายในระบบเท่านั้น
router.get("/", authMiddleware, authorizeRoles("student", "advisor", "committee", "instructor", "admin"), getStudents);

// การเพิ่มบัญชีนักศึกษาให้ Instructor/Admin เท่านั้น
router.post("/", authMiddleware, authorizeRoles("instructor", "admin"), createStudent);

module.exports = router;
