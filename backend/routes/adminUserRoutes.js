const express = require("express");
const router = express.Router();
const { authMiddleware, authorizeRoles } = require("../middleware/authMiddleware");
const { listUsers, createUser, updateUser, importUsers } = require("../controllers/adminUserController");

router.use(authMiddleware, authorizeRoles("admin"));
router.get("/", listUsers);
router.post("/", createUser);
router.post("/import", importUsers);
router.patch("/:id", updateUser);

module.exports = router;
