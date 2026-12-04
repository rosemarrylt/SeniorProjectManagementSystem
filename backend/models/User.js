
const mongoose = require("mongoose");

const ALLOWED_ROLES = [
  "student",
  "advisor",
  "committee",
  "instructor",
  "admin",
];

const userSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    firstName: {
      type: String,
      required: true,
      trim: true,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // Account source separates university allowlist users from seeded demo users.
    accountType: {
      type: String,
      enum: ["university", "mock", "test"],
      default: "university",
      index: true,
    },

    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },

    // Primary role: รองรับโค้ดเก่าที่อ่าน user.role
    role: {
      type: String,
      enum: ALLOWED_ROLES,
      default: "student",
    },

    // Multiple roles: รองรับหลายสิทธิ์ในบัญชีเดียว
    roles: {
      type: [
        {
          type: String,
          enum: ALLOWED_ROLES,
        },
      ],
      default: undefined,
    },

    department: {
      type: String,
      default: "Computer Engineering",
    },

    year: {
      type: Number,
      min: 1,
      max: 8,
      default: null,
    },

    // Current academic enrollment metadata (Gregorian calendar year).
    academicYear: {
      type: Number,
      min: 2000,
      max: 2100,
      default: null,
    },

    semester: {
      type: Number,
      enum: [1, 2, null],
      default: null,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// รองรับบัญชีเก่าที่มี role แต่ยังไม่มี roles
// แก้ไข Middleware ให้ไม่ใช้ next() callback
userSchema.pre("validate", function () {
  if (!Array.isArray(this.roles) || this.roles.length === 0) {
    this.roles = this.role ? [this.role] : ["student"];
  }

  // Remove duplicate roles
  this.roles = [...new Set(this.roles)];

  // Ensure primary role is included in roles
  if (this.role && !this.roles.includes(this.role)) {
    this.roles.push(this.role);
  }
});

// Helper สำหรับตรวจสอบสิทธิ์ของ User
userSchema.methods.hasRole = function (requiredRole) {
  const userRoles =
    Array.isArray(this.roles) && this.roles.length > 0
      ? this.roles
      : [this.role];

  return userRoles.includes(requiredRole);
};

userSchema.methods.hasAnyRole = function (requiredRoles = []) {
  const userRoles =
    Array.isArray(this.roles) && this.roles.length > 0
      ? this.roles
      : [this.role];

  return requiredRoles.some((role) => userRoles.includes(role));
};

module.exports = mongoose.model("User", userSchema);
