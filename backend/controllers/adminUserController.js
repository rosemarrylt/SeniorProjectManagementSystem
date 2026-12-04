const User = require("../models/User");
const Department = require("../models/Department");

const ROLES = ["student", "advisor", "committee", "instructor", "admin"];
const emailIsMfu = (email) => /^[^\s@]+@lamduan\.mfu\.ac\.th$/i.test(String(email || "").trim());

const validateStudentFields = async ({ year, academicYear, semester, department }) => {
  if (year != null && year !== "" && (!Number.isInteger(Number(year)) || Number(year) < 1 || Number(year) > 8)) {
    return "ชั้นปีต้องอยู่ระหว่าง 1–8";
  }
  if (academicYear != null && academicYear !== "" && (!Number.isInteger(Number(academicYear)) || Number(academicYear) < 2000 || Number(academicYear) > 2100)) {
    return "Academic Year ต้องเป็นปี ค.ศ. เช่น 2026";
  }
  if (semester != null && semester !== "" && ![1, 2].includes(Number(semester))) {
    return "Semester ต้องเป็น 1 หรือ 2";
  }
  if (department) {
    const requested = String(department).trim();
    const escaped = requested.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = await Department.findOne({ isActive: true, $or: [
      { departmentName: new RegExp(`^${escaped}$`, "i") },
      { departmentCode: requested.toUpperCase() },
    ] }).lean();
    if (!match) return `ไม่พบสาขา ${department} หรือสาขานี้ถูกปิดใช้งาน`;
    return { department: match.departmentName };
  }
  return null;
};


const listUsers = async (req, res) => {
  try {
    const { role, year, search, accountType = "all" } = req.query;
    const filter = { isDemo: { $ne: true } };
    if (accountType === "test") filter.accountType = "test";
    else if (accountType === "university") {
      filter.$or = [{ accountType: "university" }, { accountType: { $exists: false } }];
    } else if (accountType !== "all") {
      return res.status(400).json({ success: false, message: "Invalid account type filter." });
    }
    if (role && ROLES.includes(role)) filter.role = role;
    if (year && Number.isInteger(Number(year))) filter.year = Number(year);
    if (search) {
      const q = String(search).trim();
      filter.$and = [
        ...(filter.$and || []),
        { $or: [
          { firstName: new RegExp(q, "i") }, { lastName: new RegExp(q, "i") },
          { email: new RegExp(q, "i") }, { studentId: new RegExp(q, "i") },
        ] },
      ];
    }
    const users = await User.find(filter).select("-__v").sort({ role: 1, year: 1, studentId: 1 }).lean();
    res.json({ success: true, users });
  } catch (error) {
    console.error("Admin list users:", error);
    res.status(500).json({ success: false, message: "ไม่สามารถโหลดรายชื่อผู้ใช้ได้" });
  }
};

const createUser = async (req, res) => {
  try {
    const { studentId, firstName, lastName, email, role = "student", year = null, department, academicYear = null, semester = null } = req.body;
    if (!studentId || !firstName || !lastName || !email) {
      return res.status(400).json({ success: false, message: "กรุณากรอกรหัสผู้ใช้ ชื่อ นามสกุล และอีเมล" });
    }
    if (!emailIsMfu(email)) {
      return res.status(400).json({ success: false, message: "บัญชีมหาวิทยาลัยต้องใช้อีเมล @lamduan.mfu.ac.th เท่านั้น" });
    }
    if (!ROLES.includes(role)) return res.status(400).json({ success: false, message: "Role ไม่ถูกต้อง" });
    let normalizedDepartment = department;
    if (role === "student") {
      const validation = await validateStudentFields({ year, academicYear, semester, department });
      if (typeof validation === "string") return res.status(400).json({ success: false, message: validation });
      if (validation?.department) normalizedDepartment = validation.department;
    }

    const user = await User.create({
      studentId: String(studentId).trim(),
      firstName: String(firstName).trim(),
      lastName: String(lastName).trim(),
      email: String(email).trim().toLowerCase(),
      role, roles: [role],
      year: role === "student" && year != null && year !== "" ? Number(year) : null,
      academicYear: role === "student" && academicYear != null && academicYear !== "" ? Number(academicYear) : null,
      semester: role === "student" && semester != null && semester !== "" ? Number(semester) : null,
      department: role === "student" ? normalizedDepartment : (department || ""),
      accountType: "university", isDemo: false, isActive: true,
    });
    res.status(201).json({ success: true, user });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "รหัสผู้ใช้หรืออีเมลนี้มีในระบบแล้ว" });
    console.error("Admin create user:", error);
    res.status(500).json({ success: false, message: "ไม่สามารถเพิ่มผู้ใช้ได้" });
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const allowed = ["firstName", "lastName", "email", "role", "year", "department", "academicYear", "semester", "isActive"];
    const updates = {};
    for (const key of allowed) if (req.body[key] !== undefined) updates[key] = req.body[key];
    if (updates.email && !emailIsMfu(updates.email)) {
      return res.status(400).json({ success: false, message: "บัญชีมหาวิทยาลัยต้องใช้อีเมล @lamduan.mfu.ac.th เท่านั้น" });
    }
    if (updates.role && !ROLES.includes(updates.role)) return res.status(400).json({ success: false, message: "Role ไม่ถูกต้อง" });
    if (updates.email) updates.email = String(updates.email).trim().toLowerCase();
    if (updates.role) updates.roles = [updates.role];
    if (updates.role === "student" || (updates.department !== undefined || updates.year !== undefined || updates.academicYear !== undefined || updates.semester !== undefined)) {
      const validation = await validateStudentFields({
        year: updates.year, academicYear: updates.academicYear, semester: updates.semester, department: updates.department,
      });
      if (typeof validation === "string") return res.status(400).json({ success: false, message: validation });
      if (validation?.department) updates.department = validation.department;
    }
    const user = await User.findOneAndUpdate(
      {
        _id: id,
        accountType: { $in: ["university", "test", null] },
        isDemo: { $ne: true },
      },
      { $set: updates }, { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ success: false, message: "ไม่พบผู้ใช้" });
    res.json({ success: true, user });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "อีเมลนี้มีในระบบแล้ว" });
    console.error("Admin update user:", error);
    res.status(500).json({ success: false, message: "ไม่สามารถแก้ไขผู้ใช้ได้" });
  }
};


const importUsers = async (req, res) => {
  try {
    const rows = req.body?.rows;
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ success: false, message: "ไม่พบรายชื่อสำหรับนำเข้า" });
    }
    if (rows.length > 1000) {
      return res.status(400).json({ success: false, message: "นำเข้าได้ครั้งละไม่เกิน 1,000 รายชื่อ" });
    }

    const normalized = rows.map((row, index) => ({
      rowNumber: Number(row.rowNumber) || index + 2,
      studentId: String(row.studentId ?? row.StudentID ?? "").trim(),
      firstName: String(row.firstName ?? row.FirstName ?? "").trim(),
      lastName: String(row.lastName ?? row.LastName ?? "").trim(),
      email: String(row.email ?? row.Email ?? "").trim().toLowerCase(),
      year: row.year === "" || row.year == null ? null : Number(row.year),
      academicYear: row.academicYear === "" || row.academicYear == null ? null : Number(row.academicYear),
      semester: row.semester === "" || row.semester == null ? null : Number(row.semester),
      department: String(row.department ?? row.Department ?? "").trim(),
      role: String(row.role ?? row.Role ?? "student").trim().toLowerCase(),
    }));

    const errors = [];
    const seenIds = new Set();
    const seenEmails = new Set();
    for (const row of normalized) {
      const label = `แถว ${row.rowNumber}`;
      if (!row.studentId || !row.firstName || !row.lastName || !row.email) {
        errors.push({ row: row.rowNumber, message: `${label}: ต้องกรอกรหัส ชื่อ นามสกุล และอีเมล` });
        continue;
      }
      if (!emailIsMfu(row.email)) errors.push({ row: row.rowNumber, message: `${label}: อีเมลต้องลงท้าย @lamduan.mfu.ac.th` });
      if (!ROLES.includes(row.role)) errors.push({ row: row.rowNumber, message: `${label}: Role ไม่ถูกต้อง` });
      if (row.role === "student" && row.year != null && (!Number.isInteger(row.year) || row.year < 1 || row.year > 8)) {
        errors.push({ row: row.rowNumber, message: `${label}: ชั้นปีต้องอยู่ระหว่าง 1–8` });
      }
      if (row.role === "student" && row.academicYear != null && (!Number.isInteger(row.academicYear) || row.academicYear < 2000 || row.academicYear > 2100)) {
        errors.push({ row: row.rowNumber, message: `${label}: Academic Year ต้องเป็นปี ค.ศ. เช่น 2026` });
      }
      if (row.role === "student" && row.semester != null && ![1, 2].includes(row.semester)) {
        errors.push({ row: row.rowNumber, message: `${label}: Semester ต้องเป็น 1 หรือ 2` });
      }
      if (row.role === "student" && !row.department) errors.push({ row: row.rowNumber, message: `${label}: กรุณาระบุสาขา` });
      if (seenIds.has(row.studentId)) errors.push({ row: row.rowNumber, message: `${label}: รหัสซ้ำภายในไฟล์` });
      if (seenEmails.has(row.email)) errors.push({ row: row.rowNumber, message: `${label}: อีเมลซ้ำภายในไฟล์` });
      seenIds.add(row.studentId);
      seenEmails.add(row.email);
    }

    if (errors.length) return res.status(422).json({ success: false, message: "พบข้อมูลที่ต้องแก้ไขก่อนนำเข้า", errors });

    const studentDepartments = [...new Set(normalized.filter(r => r.role === "student").map(r => r.department))];
    const departmentDocs = await Department.find({ isActive: true, $or: [
      { departmentName: { $in: studentDepartments } },
      { departmentCode: { $in: studentDepartments.map(value => value.toUpperCase()) } },
    ] }).lean();
    const departmentMap = new Map();
    for (const dep of departmentDocs) {
      departmentMap.set(dep.departmentName, dep.departmentName);
      departmentMap.set(dep.departmentCode, dep.departmentName);
    }
    for (const row of normalized) {
      if (row.role !== "student") continue;
      const canonical = departmentMap.get(row.department) || departmentMap.get(row.department.toUpperCase());
      if (!canonical) errors.push({ row: row.rowNumber, message: `แถว ${row.rowNumber}: ไม่พบสาขา ${row.department} หรือสาขานี้ถูกปิดใช้งาน` });
      else row.department = canonical;
    }
    if (errors.length) return res.status(422).json({ success: false, message: "พบข้อมูลที่ต้องแก้ไขก่อนนำเข้า", errors });

    const ids = normalized.map((r) => r.studentId);
    const emails = normalized.map((r) => r.email);
    const existing = await User.find({ $or: [{ studentId: { $in: ids } }, { email: { $in: emails } }] })
      .select("studentId email").lean();
    const existingIds = new Set(existing.map((u) => u.studentId));
    const existingEmails = new Set(existing.map((u) => u.email?.toLowerCase()));
    const conflicts = [];
    for (const row of normalized) {
      if (existingIds.has(row.studentId)) conflicts.push({ row: row.rowNumber, message: `แถว ${row.rowNumber}: รหัส ${row.studentId} มีในระบบแล้ว` });
      if (existingEmails.has(row.email)) conflicts.push({ row: row.rowNumber, message: `แถว ${row.rowNumber}: อีเมล ${row.email} มีในระบบแล้ว` });
    }
    if (conflicts.length) return res.status(409).json({ success: false, message: "พบรายชื่อซ้ำกับข้อมูลในระบบ ไม่มีการนำเข้ารายการใด", errors: conflicts });

    const docs = normalized.map(({ rowNumber, ...row }) => ({
      ...row, roles: [row.role], year: row.role === "student" ? row.year : null,
      accountType: "university", isDemo: false, isActive: true,
    }));
    const created = await User.insertMany(docs, { ordered: true });
    return res.status(201).json({ success: true, imported: created.length, users: created });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "มีรหัสผู้ใช้หรืออีเมลซ้ำกับข้อมูลในระบบ กรุณา Refresh แล้วตรวจสอบอีกครั้ง" });
    console.error("Admin import users:", error);
    return res.status(500).json({ success: false, message: "ไม่สามารถนำเข้ารายชื่อได้" });
  }
};

module.exports = { listUsers, createUser, updateUser, importUsers };
