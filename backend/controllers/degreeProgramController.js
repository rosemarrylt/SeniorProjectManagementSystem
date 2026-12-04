const DegreeProgram = require("../models/DegreeProgram");
const Department = require("../models/Department");
const User = require("../models/User");

const DEFAULT_PROGRAMS = [
  {
    programCode: "BENG",
    programName: "Bachelor of Engineering (B.Eng.)",
    majors: [
      { majorCode: "computer_engineering", majorName: "Computer Engineering" },
      { majorCode: "software_engineering", majorName: "Software Engineering" },
      { majorCode: "digital_communication_engineering", majorName: "Digital and Communication Engineering" },
    ],
  },
  {
    programCode: "BSC",
    programName: "Bachelor of Science (B.Sc.)",
    majors: [
      { majorCode: "digital_business_innovation", majorName: "Digital Business Innovation" },
      { majorCode: "multimedia_animation", majorName: "Multimedia Animation Technology" },
    ],
  },
];

async function ensureDefaultPrograms() {
  for (const item of DEFAULT_PROGRAMS) {
    await DegreeProgram.updateOne(
      { programCode: item.programCode.toUpperCase() },
      { $setOnInsert: item },
      { upsert: true }
    );
  }
}

function escapeRegex(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const LEGACY_MAJOR_NAMES = {
  digital_business_innovation: ["Digital Technology for Business Innovation"],
  multimedia_animation: ["Multimedia Technology and Animation", "Multimedia Animation"],
};

// DegreeProgram is the source of truth for majors. Keep the legacy Department
// collection in sync because Student records/imports still reference it.
async function syncMajorDepartment(major, isActive = true) {
  const majorCode = String(major.majorCode || "").trim().toLowerCase();
  const majorName = String(major.majorName || "").trim();
  if (!majorCode || !majorName) return null;

  const legacyNames = LEGACY_MAJOR_NAMES[majorCode] || [];
  const namePatterns = [majorName, ...legacyNames].map((name) => new RegExp(`^${escapeRegex(name)}$`, "i"));
  let department = await Department.findOne({
    $or: [
      { departmentCode: majorCode.toUpperCase() },
      ...namePatterns.map((departmentName) => ({ departmentName })),
    ],
  });

  if (department) {
    const changed = department.departmentName !== majorName || department.isActive !== Boolean(isActive);
    if (changed) {
      const previousName = department.departmentName;
      department.departmentName = majorName;
      department.isActive = Boolean(isActive);
      // Preserve an existing department code where possible so old user records remain valid.
      await department.save();
      if (previousName !== majorName) {
        await User.updateMany({ department: previousName }, { $set: { department: majorName } });
      }
    }
    for (const legacyName of legacyNames) {
      await User.updateMany({ department: legacyName }, { $set: { department: majorName } });
    }
    return department;
  }

  const created = await Department.create({
    departmentCode: majorCode.toUpperCase(),
    departmentName: majorName,
    faculty: "",
    description: "Synchronized from Academic Program Management",
    isActive: Boolean(isActive),
  });
  for (const legacyName of legacyNames) {
    await User.updateMany({ department: legacyName }, { $set: { department: majorName } });
  }
  return created;
}

async function syncAllMajorDepartments() {
  const programs = await DegreeProgram.find().lean();
  const activeMajorKeys = new Set();
  for (const program of programs) {
    for (const major of program.majors || []) {
      const key = String(major.majorCode || "").trim().toLowerCase();
      if (key && program.isActive !== false && major.isActive !== false) activeMajorKeys.add(key);
    }
  }

  for (const program of programs) {
    for (const major of program.majors || []) {
      const key = String(major.majorCode || "").trim().toLowerCase();
      const active = activeMajorKeys.has(key);
      try {
        await syncMajorDepartment(major, active);
      } catch (error) {
        // A department code/name uniqueness conflict should be visible in logs,
        // but must not make the public degree-program read endpoint unavailable.
        console.error("Sync major to Department failed:", major.majorCode, error.message);
      }
    }
  }
}

const listDegreePrograms = async (req, res) => {
  try {
    await ensureDefaultPrograms();
    const isAdmin = req.user?.role === "admin" ||
      (Array.isArray(req.user?.roles) && req.user.roles.includes("admin"));
    if (isAdmin) await syncAllMajorDepartments();
    const filter = isAdmin ? {} : { isActive: true };
    const programs = await DegreeProgram.find(filter).sort({ programName: 1 }).lean();
    const result = programs.map((program) => ({
      ...program,
      majors: (program.majors || []).filter((major) => isAdmin || major.isActive),
    }));
    return res.json({ success: true, programs: result });
  } catch (error) {
    console.error("List degree programs:", error);
    return res.status(500).json({ success: false, message: "Unable to load degree programs." });
  }
};

const createDegreeProgram = async (req, res) => {
  try {
    const programCode = String(req.body.programCode || "").trim().toUpperCase();
    const programName = String(req.body.programName || "").trim();
    if (!programCode || !programName) {
      return res.status(400).json({ success: false, message: "Program code and name are required." });
    }
    const program = await DegreeProgram.create({
      programCode, programName,
      description: String(req.body.description || "").trim(),
      majors: [],
      isActive: req.body.isActive !== false,
    });
    return res.status(201).json({ success: true, program });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "Program code already exists." });
    console.error("Create degree program:", error);
    return res.status(500).json({ success: false, message: "Unable to create degree program." });
  }
};

const updateDegreeProgram = async (req, res) => {
  try {
    const updates = {};
    for (const key of ["programName", "description", "isActive"]) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    if (updates.programName !== undefined) updates.programName = String(updates.programName).trim();
    if (updates.description !== undefined) updates.description = String(updates.description).trim();
    const program = await DegreeProgram.findByIdAndUpdate(
      req.params.id, { $set: updates }, { new: true, runValidators: true }
    );
    if (!program) return res.status(404).json({ success: false, message: "Degree program not found." });
    await syncAllMajorDepartments();
    return res.json({ success: true, program });
  } catch (error) {
    console.error("Update degree program:", error);
    return res.status(500).json({ success: false, message: "Unable to update degree program." });
  }
};

const addMajor = async (req, res) => {
  try {
    const majorCode = String(req.body.majorCode || "").trim().toLowerCase().replace(/\s+/g, "_");
    const majorName = String(req.body.majorName || "").trim();
    if (!majorCode || !majorName) return res.status(400).json({ success: false, message: "Major code and name are required." });
    const program = await DegreeProgram.findById(req.params.id);
    if (!program) return res.status(404).json({ success: false, message: "Degree program not found." });
    if (program.majors.some((item) => item.majorCode === majorCode || item.majorName.toLowerCase() === majorName.toLowerCase())) {
      return res.status(409).json({ success: false, message: "This major already exists in the selected degree program." });
    }
    program.majors.push({ majorCode, majorName, isActive: true });
    await program.save();
    await syncMajorDepartment({ majorCode, majorName }, program.isActive !== false);
    return res.status(201).json({ success: true, program });
  } catch (error) {
    console.error("Add major:", error);
    return res.status(500).json({ success: false, message: "Unable to add major." });
  }
};

const updateMajor = async (req, res) => {
  try {
    const program = await DegreeProgram.findById(req.params.id);
    if (!program) return res.status(404).json({ success: false, message: "Degree program not found." });
    const major = program.majors.id(req.params.majorId);
    if (!major) return res.status(404).json({ success: false, message: "Major not found." });
    const previousMajor = { majorCode: major.majorCode, majorName: major.majorName };
    if (req.body.majorCode !== undefined) {
      const nextCode = String(req.body.majorCode).trim().toLowerCase().replace(/\s+/g, "_");
      if (!nextCode) return res.status(400).json({ success: false, message: "Major code is required." });
      if (program.majors.some((item) => String(item._id) !== String(major._id) && item.majorCode === nextCode)) {
        return res.status(409).json({ success: false, message: "Major code already exists in this program." });
      }
      major.majorCode = nextCode;
    }
    if (req.body.majorName !== undefined) major.majorName = String(req.body.majorName).trim();
    if (req.body.isActive !== undefined) major.isActive = Boolean(req.body.isActive);
    await program.save();
    await syncMajorDepartment(previousMajor, false);
    await syncAllMajorDepartments();
    return res.json({ success: true, program });
  } catch (error) {
    console.error("Update major:", error);
    return res.status(500).json({ success: false, message: "Unable to update major." });
  }
};

module.exports = { listDegreePrograms, createDegreeProgram, updateDegreeProgram, addMajor, updateMajor };
