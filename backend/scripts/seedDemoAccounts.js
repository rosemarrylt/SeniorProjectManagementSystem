
require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../models/User");

const demoAccounts = [
  {
    studentId: "DEMO-STUDENT-001",
    firstName: "Demo",
    lastName: "Student",
    email: "demo.student@example.test",
    role: "student",
    year: 4,
  },
  {
    studentId: "DEMO-ADVISOR-001",
    firstName: "Demo",
    lastName: "Advisor",
    email: "demo.advisor@example.test",
    role: "advisor",
  },
  {
    studentId: "DEMO-COMMITTEE-001",
    firstName: "Demo",
    lastName: "Committee",
    email: "demo.committee@example.test",
    role: "committee",
  },
  {
    studentId: "DEMO-INSTRUCTOR-001",
    firstName: "Demo",
    lastName: "Instructor",
    email: "demo.instructor@example.test",
    role: "instructor",
  },
  {
    studentId: "DEMO-ADMIN-001",
    firstName: "Demo",
    lastName: "Admin",
    email: "demo.admin@example.test",
    role: "admin",
  },
];

async function run() {
  try {
    // Prevent demo seeding in production
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Refusing to seed demo accounts in production."
      );
    }

    // Check demo mode
    if (process.env.DEMO_MODE !== "true") {
      throw new Error(
        "Please set DEMO_MODE=true in your .env file."
      );
    }

    // Check MongoDB connection string
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
      throw new Error(
        "MONGODB_URI is missing. Please check your backend/.env file."
      );
    }

    // Connect to MongoDB Atlas
    console.log("Connecting to MongoDB...");

    await mongoose.connect(mongoUri);

    console.log("MongoDB connected successfully.");

    // Seed demo accounts
    for (const account of demoAccounts) {
      await User.findOneAndUpdate(
        { studentId: account.studentId },
        {
          $set: {
            ...account,
            roles: [account.role],
            accountType: "mock",
            isDemo: true,
            isActive: true,
            department: "Computer Engineering",
          },
        },
        {
          upsert: true,
          new: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );

      console.log(`Created/Updated: ${account.email}`);
    }

    console.log(
      `\nSuccessfully seeded ${demoAccounts.length} demo accounts.`
    );
  } catch (error) {
    console.error("\nSeed failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
      console.log("MongoDB disconnected.");
    }
  }
}

run();
