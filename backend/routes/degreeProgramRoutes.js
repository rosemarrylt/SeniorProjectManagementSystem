const express = require("express");
const router = express.Router();
const { authMiddleware, authorizeRoles } = require("../middleware/authMiddleware");
const {
  listDegreePrograms, createDegreeProgram, updateDegreeProgram, addMajor, updateMajor,
} = require("../controllers/degreeProgramController");

// Public-to-authenticated-app read endpoint; admins also receive inactive entries.
router.get("/", (req, res, next) => {
  if (req.headers.authorization) return authMiddleware(req, res, next);
  return next();
}, listDegreePrograms);

router.use(authMiddleware, authorizeRoles("admin"));
router.post("/", createDegreeProgram);
router.patch("/:id", updateDegreeProgram);
router.post("/:id/majors", addMajor);
router.patch("/:id/majors/:majorId", updateMajor);

module.exports = router;
