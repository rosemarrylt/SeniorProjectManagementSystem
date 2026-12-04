
const User = require("../models/User");

// Get all students
const getStudents = async (req, res) => {
  try {
    const students = await User.find({
      role: "student",
      isActive: true,
    }).select("-__v");

    return res.status(200).json({
      success: true,
      count: students.length,
      data: students,
    });
  } catch (error) {
    console.error("Get students error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to get students.",
    });
  }
};

// Get active advisor and committee accounts for the Create Project form.
const getProjectStaff = async (req, res) => {
  try {
    const staff = await User.find({
      isActive: true,
      $or: [
        { role: { $in: ["advisor", "committee"] } },
        { roles: { $in: ["advisor", "committee"] } },
      ],
    })
      .select("_id firstName lastName email role roles department")
      .sort({ firstName: 1, lastName: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: staff.length,
      data: staff,
    });
  } catch (error) {
    console.error("Get project staff error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to get advisor and committee accounts.",
    });
  }
};

// Create a student (for testing)
const createStudent = async (req, res) => {
  try {
    const {
      studentId,
      firstName,
      lastName,
      email,
      year,
    } = req.body;

    if (!studentId || !firstName || !lastName || !email) {
      return res.status(400).json({
        success: false,
        message: "Please provide studentId, firstName, lastName and email.",
      });
    }

    const existingUser = await User.findOne({
      $or: [
        { studentId },
        { email: email.toLowerCase() },
      ],
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Student ID or email already exists.",
      });
    }

    const student = await User.create({
      studentId,
      firstName,
      lastName,
      email,
      year,
      role: "student",
    });

    return res.status(201).json({
      success: true,
      message: "Student created successfully.",
      data: student,
    });
  } catch (error) {
    console.error("Create student error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create student.",
    });
  }
};

module.exports = {
  getStudents,
  getProjectStaff,
  createStudent,
};
