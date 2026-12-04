
const path = require("path");

// Load environment variables from backend/.env
require("dotenv").config({
  path: path.resolve(__dirname, "../.env")
});

const mongoose = require("mongoose");
const crypto = require("crypto");
const fs = require("fs");
const User = require("../models/User");

const ALLOWED_ROLES = [
  "student",
  "advisor",
  "committee",
  "instructor",
  "admin"
];

// อนุญาตเฉพาะ Gmail และอีเมลมหาวิทยาลัย MFU
const ALLOWED_EMAIL_PATTERN =
  /^[a-zA-Z0-9._%+-]+@(gmail\.com|lamduan\.mfu\.ac\.th)$/i;

const isProduction =
  process.env.NODE_ENV === "production";

async function main() {
  // ตรวจสอบ Environment
  if (
    isProduction ||
    process.env.TEST_GOOGLE_LOGIN_ENABLED !== "true"
  ) {
    throw new Error(
      "Refusing to sync test accounts: enable TEST_GOOGLE_LOGIN_ENABLED=true in a non-production environment."
    );
  }

  // ตรวจสอบ MongoDB URI
  if (!process.env.MONGODB_URI) {
    throw new Error(
      "MONGODB_URI is not configured. Check backend/.env"
    );
  }

  // อ่านไฟล์บัญชีทดสอบ
  const configPath = path.resolve(
    __dirname,
    "../config/testGoogleAccounts.json"
  );

  if (!fs.existsSync(configPath)) {
    throw new Error(
      `Missing test account file: ${configPath}`
    );
  }

  let accounts;

  try {
    accounts = JSON.parse(
      fs.readFileSync(configPath, "utf8")
    );
  } catch (error) {
    throw new Error(
      `Invalid JSON in testGoogleAccounts.json: ${error.message}`
    );
  }

  if (!Array.isArray(accounts) || accounts.length === 0) {
    throw new Error(
      "Test account config must be a non-empty JSON array."
    );
  }

  // ตรวจสอบข้อมูลทุกบัญชีก่อนเชื่อมต่อฐานข้อมูล
  const validatedAccounts = [];
  const seenEmails = new Set();

  for (const [index, entry] of accounts.entries()) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error(
        `Invalid account at position ${index + 1}. Each item must be an object.`
      );
    }

    const email = String(entry.email || "")
      .trim()
      .toLowerCase();

    const role = String(entry.role || "")
      .trim()
      .toLowerCase();

    if (!ALLOWED_EMAIL_PATTERN.test(email)) {
      throw new Error(
        `Invalid test email address at position ${index + 1}: ${email || "<empty>"}`
      );
    }

    if (seenEmails.has(email)) {
      throw new Error(
        `Duplicate email in testGoogleAccounts.json: ${email}`
      );
    }

    seenEmails.add(email);

    if (!ALLOWED_ROLES.includes(role)) {
      throw new Error(
        `Invalid role for ${email}: ${role}`
      );
    }

    if (
      !String(entry.firstName || "").trim() ||
      !String(entry.lastName || "").trim()
    ) {
      throw new Error(
        `firstName and lastName are required for ${email}`
      );
    }

    if (
      role === "student" &&
      entry.year !== undefined &&
      (!Number.isInteger(Number(entry.year)) ||
        Number(entry.year) < 1 ||
        Number(entry.year) > 8)
    ) {
      throw new Error(
        `Invalid study year for ${email}: ${entry.year}`
      );
    }

    validatedAccounts.push({
      email,
      role,
      firstName: String(entry.firstName).trim(),
      lastName: String(entry.lastName).trim(),
      department: String(
        entry.department || "Computer Engineering"
      ).trim(),
      year: role === "student"
        ? Number(entry.year) || 4
        : null
    });
  }

  console.log("Connecting to MongoDB...");

  await mongoose.connect(process.env.MONGODB_URI);

  console.log("MongoDB connected.");

  let created = 0;
  let updated = 0;

  for (const entry of validatedAccounts) {
    const {
      email,
      role,
      firstName,
      lastName,
      department,
      year
    } = entry;

    // ค้นหาบัญชีเดิม
    const existing = await User.findOne({ email });

    // ป้องกันการเขียนทับบัญชีจริง
    if (existing && existing.accountType !== "test") {
      throw new Error(
        `Refusing to overwrite non-test account ${email} (accountType=${existing.accountType || "legacy"}).`
      );
    }

    // สร้าง Test ID
    const studentId = `TEST-${crypto
      .createHash("sha256")
      .update(email)
      .digest("hex")
      .slice(0, 12)
      .toUpperCase()}`;

    const user = existing || new User({ email });

    user.studentId = studentId;
    user.firstName = firstName;
    user.lastName = lastName;
    user.email = email;

    user.accountType = "test";
    user.isDemo = false;
    user.isActive = true;

    user.role = role;
    user.roles = [role];

    user.department = department;
    user.year = year;

    await user.save();

    if (existing) {
      updated++;
    } else {
      created++;
    }

    console.log(
      `${existing ? "Updated" : "Created"}: ${email} -> ${role}`
    );
  }

  console.log("--------------------------------");
  console.log("Test account synchronization completed.");
  console.log(`Created: ${created}`);
  console.log(`Updated: ${updated}`);
  console.log(`Total accounts: ${validatedAccounts.length}`);
  console.log("--------------------------------");
}

main()
  .catch((error) => {
    console.error("\nSYNC ERROR:");
    console.error(error.message || error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
