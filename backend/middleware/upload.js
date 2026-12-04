
const multer = require("multer");
const path = require("path");

// เก็บไฟล์ชั่วคราวใน Memory ก่อนตรวจสอบข้อมูล
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const isPDF =
    file.mimetype === "application/pdf" &&
    path.extname(file.originalname).toLowerCase() === ".pdf";

  if (!isPDF) {
    return cb(new Error("Only PDF files are allowed."));
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 1,
  },
});

module.exports = upload;
