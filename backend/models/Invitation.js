
const mongoose = require("mongoose");

const invitationSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    invitedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Invitation category
    invitationType: {
      type: String,
      enum: ["student_member", "staff_assignment"],
      default: "student_member",
      index: true,
    },

    // Role for staff invitations
    invitedRole: {
      type: String,
      enum: ["advisor", "coAdvisor", "committee"],
      default: undefined,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "declined"],
      default: "pending",
    },

    // Store only SHA-256 hash.
    // Raw token is sent by email only.
    tokenHash: {
      type: String,
      required: true,
      select: false,
    },

    tokenExpiresAt: {
      type: Date,
      required: true,
    },

    respondedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Prevent duplicate pending invitations
invitationSchema.index(
  { project: 1, invitedUser: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "pending" },
  }
);

// Unique invitation token hash
invitationSchema.index(
  { tokenHash: 1 },
  { unique: true, sparse: true }
);

// Search staff invitations by recipient
invitationSchema.index({
  invitedUser: 1,
  invitationType: 1,
  status: 1,
});

module.exports = mongoose.model("Invitation", invitationSchema);
