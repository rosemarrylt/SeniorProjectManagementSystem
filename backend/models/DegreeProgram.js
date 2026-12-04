const mongoose = require("mongoose");

const majorSchema = new mongoose.Schema({
  majorCode: { type: String, required: true, trim: true, lowercase: true },
  majorName: { type: String, required: true, trim: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const degreeProgramSchema = new mongoose.Schema({
  programCode: { type: String, required: true, trim: true, uppercase: true, unique: true },
  programName: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: "" },
  majors: { type: [majorSchema], default: [] },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

module.exports = mongoose.model("DegreeProgram", degreeProgramSchema);
