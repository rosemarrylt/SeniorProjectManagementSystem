
const mongoose = require("mongoose");

// ผลการประเมินแยกตามผู้ประเมิน
const evaluationSchema = new mongoose.Schema(
  {
    evaluator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    evaluatorRole: {
      type: String,
      enum: ["advisor", "committee"],
      required: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
    },
    maxScore: {
      type: Number,
      required: true,
      min: 1,
    },
    feedback: {
      type: String,
      default: "",
      trim: true,
    },
    evaluatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

// ประวัติการส่งเอกสารแต่ละเวอร์ชัน
const versionSchema = new mongoose.Schema(
  {
    version: { type: Number, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    file: {
      fileName: { type: String, required: false },
      fileUrl: { type: String, required: false },
      mimeType: { type: String, default: "application/pdf" },
      size: { type: Number, default: 0 },
    },
    presentationUrl: {
      type: String,
      trim: true,
      default: "",
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    submittedAt: { type: Date, default: Date.now },

    // ผลประเมินของเวอร์ชันนี้
    evaluations: {
      type: [evaluationSchema],
      default: [],
    },

    // เก็บ review เดิมไว้เพื่อไม่ให้กระทบระบบเก่า
    review: {
      status: {
        type: String,
        enum: ["pending", "revision_requested", "approved", "rejected"],
        default: "pending",
      },
      feedback: { type: String, default: "" },
      reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      reviewedAt: { type: Date, default: null },
    },
  },
  { _id: true }
);

// Submission หลักของแต่ละ Project และ Phase
const submissionSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    phase: {
      type: String,
      enum: [
        "proposal",
        "progress1",
        "progress2",
        "progress3",
        "finalPresentation",
        "finalDocumentation",
      ],
      required: true,
    },
    currentVersion: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ["pending", "revision_requested", "approved", "rejected"],
      default: "pending",
    },
    versions: { type: [versionSchema], default: [] },
  },
  { timestamps: true }
);

submissionSchema.index({ project: 1, phase: 1 }, { unique: true });

module.exports = mongoose.model("Submission", submissionSchema);
