const mongoose = require("mongoose");

const academicTermSchema = new mongoose.Schema(
  {
    academicYear: { type: Number, required: true, min: 2000, max: 2100 },
    semester: { type: Number, required: true, enum: [1, 2] },
    // Optional mapping: an academic term can host Part 1 or Part 2.
    // Kept optional for backward compatibility with existing term records.
    projectPart: { type: String, enum: ["part1", "part2"], default: null },
    // Keep as YYYY-MM-DD to avoid timezone shifting in date inputs.
    deadlineDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
  },
  { timestamps: true }
);

academicTermSchema.index({ academicYear: 1, semester: 1 }, { unique: true });

module.exports = mongoose.model("AcademicTerm", academicTermSchema);
