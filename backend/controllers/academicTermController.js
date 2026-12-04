const AcademicTerm = require("../models/AcademicTerm");

const listAcademicTerms = async (req, res) => {
  try {
    const terms = await AcademicTerm.find()
      .sort({ deadlineDate: -1, academicYear: -1, semester: -1 })
      .lean();
    res.json({ success: true, terms });
  } catch (error) {
    console.error("Admin list academic terms:", error);
    res.status(500).json({ success: false, message: "ไม่สามารถโหลดข้อมูลภาคการศึกษาได้" });
  }
};

const saveAcademicTerm = async (req, res) => {
  try {
    const academicYear = Number(req.body.academicYear);
    const semester = Number(req.body.semester);
    const deadlineDate = String(req.body.deadlineDate || "").trim();
    const projectPart = req.body.projectPart === "" ? null : (req.body.projectPart ?? undefined);

    if (!Number.isInteger(academicYear) || academicYear < 2000 || academicYear > 2100) {
      return res.status(400).json({ success: false, message: "ปีการศึกษาไม่ถูกต้อง" });
    }
    if (![1, 2].includes(semester)) {
      return res.status(400).json({ success: false, message: "ภาคเรียนต้องเป็น 1 หรือ 2" });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadlineDate)) {
      return res.status(400).json({ success: false, message: "กรุณาระบุวันกำหนดส่งให้ถูกต้อง" });
    }
    const parsed = new Date(`${deadlineDate}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== deadlineDate) {
      return res.status(400).json({ success: false, message: "วันที่กำหนดส่งไม่ถูกต้อง" });
    }

    if (projectPart !== undefined && projectPart !== null && !["part1", "part2"].includes(projectPart)) {
      return res.status(400).json({ success: false, message: "Project Part ต้องเป็น part1 หรือ part2" });
    }

    // 1. ป้องกันไม่ให้ปีการศึกษาเดียวกันตั้ง Project Part ซ้ำกันทั้ง 2 เทอม
    if (projectPart) {
      const otherSemester = semester === 1 ? 2 : 1;
      const siblingTerm = await AcademicTerm.findOne({
        academicYear,
        semester: otherSemester,
      }).lean();

      if (siblingTerm?.projectPart === projectPart) {
        const partLabel = projectPart === "part1" ? "Senior Project 1" : "Senior Project 2";
        return res.status(409).json({
          success: false,
          code: "DUPLICATE_PROJECT_PART_IN_YEAR",
          message: `ปีการศึกษา ${academicYear} ภาคเรียนที่ ${otherSemester} ถูกกำหนดเป็น ${partLabel} ไปแล้ว ไม่สามารถตั้งซ้ำกันในปีเดียวกันได้`,
        });
      }
    }

    // 2. ล็อก Project Part หากภาคเรียนนี้เคยกำหนดไว้แล้ว (แก้ได้เฉพาะวันกำหนดส่ง)
    const lockedMessage = "ไม่สามารถเปลี่ยน Project Part ได้ เนื่องจากภาคเรียนนี้ถูกกำหนดไว้แล้ว (แก้ไขได้เฉพาะวันกำหนดส่ง)";
    const existing = await AcademicTerm.findOne({ academicYear, semester }).lean();
    if (existing?.projectPart && projectPart !== undefined && projectPart !== existing.projectPart) {
      return res.status(409).json({ success: false, code: "PROJECT_PART_LOCKED", message: lockedMessage });
    }

    const update = { deadlineDate };
    if (projectPart !== undefined) update.projectPart = projectPart;

    const filter = { academicYear, semester };
    if (projectPart !== undefined) {
      filter.$or = [
        { projectPart: null },
        { projectPart: { $exists: false } },
        ...(projectPart ? [{ projectPart }] : []),
      ];
    }

    let term;
    try {
      term = await AcademicTerm.findOneAndUpdate(
        filter,
        { $set: update },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
      );
    } catch (error) {
      if (error?.code === 11000) {
        return res.status(409).json({ success: false, code: "PROJECT_PART_LOCKED", message: lockedMessage });
      }
      throw error;
    }

    res.json({ success: true, term, message: "บันทึกกำหนดส่งเรียบร้อยแล้ว" });
  } catch (error) {
    console.error("Admin save academic term:", error);
    res.status(500).json({ success: false, message: "ไม่สามารถบันทึกกำหนดส่งได้" });
  }
};

module.exports = { listAcademicTerms, saveAcademicTerm };