const express = require("express");
const router = express.Router();
const { authMiddleware, authorizeRoles } = require("../middleware/authMiddleware");
const { listAcademicTerms, saveAcademicTerm } = require("../controllers/academicTermController");

router.use(authMiddleware, authorizeRoles("admin"));
router.get("/", listAcademicTerms);
router.put("/", saveAcademicTerm);

module.exports = router;
