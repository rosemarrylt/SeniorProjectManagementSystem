const express = require("express");
const router = express.Router();
const { authMiddleware, authorizeRoles } = require("../middleware/authMiddleware");
const { listDepartments, createDepartment, updateDepartment } = require("../controllers/departmentController");

router.use(authMiddleware, authorizeRoles("admin"));
router.get("/", listDepartments);
router.post("/", createDepartment);
router.patch("/:id", updateDepartment);

module.exports = router;
