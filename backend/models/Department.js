const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema({
  departmentCode: { type: String, required: true, trim: true, uppercase: true, unique: true },
  departmentName: { type: String, required: true, trim: true, unique: true },
  faculty: { type: String, trim: true, default: "" },
  description: { type: String, trim: true, default: "" },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

module.exports = mongoose.model("Department", departmentSchema);
