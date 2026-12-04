const mongoose = require("mongoose");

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
    evaluations: {
      type: [evaluationSchema],
      default: [],
    },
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

const embeddedSubmissionSchema = new mongoose.Schema(
  {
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

const projectSchema = new mongoose.Schema(
  {
    projectType: {
      type: String,
      enum: ["group", "individual"],
      required: true,
    },

    projectNameTH: {
      type: String,
      required: true,
      trim: true,
    },

    projectNameEN: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    projectPart: {
      type: String,
      enum: ["part1", "part2"],
      default: null,
      index: true,
    },

    academicYear: {
      type: Number,
      required: true,
    },

    degreeProgram: {
      type: String,
      required: true,
      trim: true,
    },

    major: {
      type: String,
      required: true,
      trim: true,
    },

    semester: {
      type: Number,
      enum: [1, 2],
      required: true,
    },

    leader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    members: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        role: {
          type: String,
          enum: ["leader", "member"],
          default: "member",
        },
        invitationStatus: {
          type: String,
          enum: ["pending", "accepted", "declined"],
          default: "accepted",
        },
      },
    ],

    advisor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    coAdvisor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    committee: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    status: {
      type: String,
      enum: [
        "pending",
        "active",
        "rejected",
        "completed",
        "cancelled",
      ],
      default: "pending",
    },

    currentPhase: {
      type: String,
      enum: [
        "proposal",
        "progress1",
        "progress2",
        "progress3",
        "finalPresentation",
        "finalDocumentation",
      ],
      default: "proposal",
    },

    // Embedded Submissions
    submissions: {
      type: [embeddedSubmissionSchema],
      default: [],
    },

    archive: {
      published: { type: Boolean, default: false, index: true },
      publishedAt: { type: Date, default: null },
      publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    },

    structureLocked: {
      type: Boolean,
      default: false,
      index: true,
    },
    structureLockedAt: { type: Date, default: null },
    structureLockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    structureLockedByRole: { type: String, default: "" },
    structureOverrideHistory: [
      {
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        reason: { type: String, required: true, trim: true },
        previousStructure: { type: mongoose.Schema.Types.Mixed, default: {} },
        newStructure: { type: mongoose.Schema.Types.Mixed, default: {} },
      },
    ],
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Project", projectSchema);