const Department = require("../models/Department");
const User = require("../models/User");

function makeCode(name) {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  const code = words.length > 1 ? words.map((word) => word[0]).join("") : words[0] || "DEP";
  return code.replace(/[^a-z0-9]/gi, "").slice(0, 8).toUpperCase() || "DEP";
}

async function syncLegacyDepartments() {
  const count = await Department.countDocuments();
  if (count) return;
  const names = await User.distinct("department", { department: { $type: "string", $ne: "" } });
  for (const name of names) {
    const clean = String(name).trim();
    if (!clean) continue;
    let code = makeCode(clean);
    let suffix = 2;
    while (await Department.exists({ departmentCode: code })) code = `${makeCode(clean).slice(0, 6)}${suffix++}`;
    await Department.create({ departmentCode: code, departmentName: clean, isActive: true });
  }
}

const listDepartments = async (req, res) => {
  try {
    await syncLegacyDepartments();
    const departments = await Department.find().sort({ departmentName: 1 }).lean();
    res.json({ success: true, departments });
  } catch (error) {
    console.error("Admin list departments:", error);
    res.status(500).json({ success: false, message: "ไม่สามารถโหลดข้อมูลสาขาได้" });
  }
};

const createDepartment = async (req, res) => {
  try {
    const departmentName = String(req.body.departmentName || "").trim();
    const departmentCode = String(req.body.departmentCode || makeCode(departmentName)).trim().toUpperCase();
    if (!departmentName || !departmentCode) return res.status(400).json({ success: false, message: "กรุณากรอกรหัสและชื่อสาขา" });
    const department = await Department.create({
      departmentName, departmentCode,
      faculty: String(req.body.faculty || "").trim(),
      description: String(req.body.description || "").trim(),
      isActive: true,
    });
    res.status(201).json({ success: true, department });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "รหัสหรือชื่อสาขานี้มีอยู่แล้ว" });
    console.error("Admin create department:", error);
    res.status(500).json({ success: false, message: "ไม่สามารถเพิ่มสาขาได้" });
  }
};

const updateDepartment = async (req, res) => {
  try {
    const updates = {};
    for (const key of ["departmentCode", "departmentName", "faculty", "description", "isActive"]) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    if (updates.departmentCode) updates.departmentCode = String(updates.departmentCode).trim().toUpperCase();
    if (updates.departmentName) updates.departmentName = String(updates.departmentName).trim();
    const department = await Department.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true, runValidators: true });
    if (!department) return res.status(404).json({ success: false, message: "ไม่พบสาขา" });
    res.json({ success: true, department });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "รหัสหรือชื่อสาขานี้มีอยู่แล้ว" });
    console.error("Admin update department:", error);
    res.status(500).json({ success: false, message: "ไม่สามารถแก้ไขสาขาได้" });
  }
};

module.exports = { listDepartments, createDepartment, updateDepartment };
