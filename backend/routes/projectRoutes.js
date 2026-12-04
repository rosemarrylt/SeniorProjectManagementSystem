const express = require("express");
const router = express.Router();
const { createProject, getProjects, getProjectById, updateProject, overrideProjectStructure, getMyProject } = require("../controllers/projectController");
const { authMiddleware, authorizeRoles } = require("../middleware/authMiddleware");

// Project records are available only to authenticated system users.
router.use(authMiddleware);
router.get("/", authorizeRoles("student", "advisor", "committee", "instructor", "admin"), getProjects);
router.get("/my", authorizeRoles("student"), getMyProject);
router.post("/", authorizeRoles("student"), createProject);
// Regular project edits are limited to leaders/assigned advisors; Admin has a separate audited emergency override.
router.put("/:id", authorizeRoles("student", "advisor"), updateProject);
router.patch("/:id/structure-override", authorizeRoles("admin"), overrideProjectStructure);
router.get("/:id", authorizeRoles("student", "advisor", "committee", "instructor", "admin"), getProjectById);
module.exports = router;
