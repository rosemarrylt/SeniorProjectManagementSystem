const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();
const { authMiddleware } = require("../middleware/authMiddleware");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const SAFE_NAME = /^[A-Za-z0-9._-]+\.pdf$/i;

router.get("/:fileName", authMiddleware, async (req, res) => {
  try {
    const { fileName } = req.params;
    if (!SAFE_NAME.test(fileName)) {
      return res.status(400).json({ success: false, message: "Invalid file name." });
    }

    const filePath = path.join(UPLOAD_DIR, fileName);
    console.log("CHECK FILE PATH:", filePath, "EXISTS:", fs.existsSync(filePath));

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: "File not found." });
    }

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "inline");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "private, no-store");
    return res.sendFile(filePath);
  } catch (error) {
    console.error("Serve upload error:", error);
    return res.status(500).json({ success: false, message: "Failed to open the file." });
  }
});

module.exports = router;