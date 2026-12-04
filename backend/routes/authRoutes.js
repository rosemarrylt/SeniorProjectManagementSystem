
const express = require("express");
const router = express.Router();

const {
  googleLogin,
  getDemoAccounts,
  demoLogin,
  devLogin,
  getMe,
} = require("../controllers/authController");

const {
  authMiddleware,
} = require("../middleware/authMiddleware");

// ==========================================
// GOOGLE OAUTH
// ==========================================

router.post("/google", googleLogin);

// ==========================================
// DEMO ACCOUNT SELECTOR
// ==========================================

// โหลดบัญชีทั้งหมดจาก MongoDB
router.get("/demo-accounts", getDemoAccounts);

// เข้าสู่ระบบด้วยบัญชีที่เลือก
router.post("/demo-login", demoLogin);

// ==========================================
// DEVELOPMENT LOGIN
// ==========================================

router.post("/dev-login", devLogin);

// ==========================================
// CURRENT USER
// ==========================================

router.get("/me", authMiddleware, getMe);

module.exports = router;
