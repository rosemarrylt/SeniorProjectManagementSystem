const express = require("express");
const router = express.Router();
const {
  listArchive,
  downloadPaper,
  listForAdmin,
  setPublished,
} = require("../controllers/archiveController");
const { authMiddleware, authorizeRoles } = require("../middleware/authMiddleware");

// Browsing published projects is public and read-only.
router.get("/", listArchive);

// Admin: choose which approved projects are published to the archive.
router.get("/admin", authMiddleware, authorizeRoles("admin"), listForAdmin);
router.patch("/admin/:projectId", authMiddleware, authorizeRoles("admin"), setPublished);

// Optional auth: ตรวจสอบสิทธิ์เผื่อกรณี Admin ล็อกอินเข้ามาดูไฟล์ที่ซ่อนไว้ ส่วนคนทั่วไปดูไฟล์ที่เปิดเผยแพร่ได้ทันที
const optionalAuth = (req, res, next) => {
  if (!req.headers.authorization) return next();
  return authMiddleware(req, res, () => next());
};

// Full papers of published projects are accessible to both guests and signed-in users.
router.get("/:projectId/paper", optionalAuth, downloadPaper);

module.exports = router;