const Guideline = require('../models/Guideline');

const allowedCategories = ['introduction', 'process', 'evaluation', 'template', 'schedule', 'faq', 'other'];
const allowedParts = ['part1', 'part2', 'both'];
const allowedResourceTypes = ['template', 'example', 'reference', 'other'];

function normalizePayload(body = {}) {
  const resources = Array.isArray(body.resources) ? body.resources.map((item) => ({
    title: String(item.title || '').trim(),
    url: String(item.url || '').trim(),
    type: allowedResourceTypes.includes(item.type) ? item.type : 'template',
  })) : [];
  return {
    title: String(body.title || '').trim(),
    category: allowedCategories.includes(body.category) ? body.category : 'other',
    projectPart: allowedParts.includes(body.projectPart) ? body.projectPart : 'both',
    academicYear: body.academicYear === '' || body.academicYear == null ? null : Number(body.academicYear),
    semester: body.semester === '' || body.semester == null ? null : Number(body.semester),
    content: String(body.content || '').trim(),
    resources,
    sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 0,
    isPublished: body.isPublished === true,
  };
}

function validate(payload) {
  if (!payload.title) return 'กรุณาระบุหัวข้อ';
  if (!payload.content) return 'กรุณาระบุเนื้อหา';
  if (payload.academicYear !== null && (!Number.isInteger(payload.academicYear) || payload.academicYear < 2000 || payload.academicYear > 2100)) return 'ปีการศึกษาไม่ถูกต้อง';
  if (payload.semester !== null && ![1, 2].includes(payload.semester)) return 'ภาคเรียนต้องเป็น 1 หรือ 2';
  if (payload.resources.some((r) => !r.title || !/^https?:\/\//i.test(r.url))) return 'ลิงก์เอกสารต้องมีชื่อและเป็น URL ที่ขึ้นต้นด้วย http:// หรือ https://';
  return null;
}

exports.listPublicGuidelines = async (req, res) => {
  try {
    const filter = { isPublished: true };
    if (req.query.projectPart && allowedParts.includes(req.query.projectPart)) filter.projectPart = { $in: [req.query.projectPart, 'both'] };
    if (req.query.academicYear) filter.$or = [{ academicYear: null }, { academicYear: Number(req.query.academicYear) }];
    if (req.query.semester) filter.$and = [...(filter.$and || []), { $or: [{ semester: null }, { semester: Number(req.query.semester) }] }];
    const guidelines = await Guideline.find(filter).sort({ sortOrder: 1, category: 1, createdAt: 1 }).lean();
    res.json({ success: true, guidelines });
  } catch (error) {
    console.error('List public guidelines:', error);
    res.status(500).json({ success: false, message: 'ไม่สามารถโหลด Guidelines ได้' });
  }
};

exports.listAdminGuidelines = async (req, res) => {
  try {
    const guidelines = await Guideline.find().sort({ sortOrder: 1, updatedAt: -1 }).lean();
    res.json({ success: true, guidelines });
  } catch (error) {
    console.error('List admin guidelines:', error);
    res.status(500).json({ success: false, message: 'ไม่สามารถโหลด Guidelines ได้' });
  }
};

exports.createGuideline = async (req, res) => {
  try {
    const payload = normalizePayload(req.body);
    const error = validate(payload);
    if (error) return res.status(400).json({ success: false, message: error });
    const guideline = await Guideline.create({ ...payload, createdBy: req.user?._id || null, updatedBy: req.user?._id || null });
    res.status(201).json({ success: true, guideline, message: 'เพิ่มหัวข้อ Guidelines แล้ว' });
  } catch (error) {
    console.error('Create guideline:', error);
    res.status(500).json({ success: false, message: 'ไม่สามารถเพิ่ม Guidelines ได้' });
  }
};

exports.updateGuideline = async (req, res) => {
  try {
    const payload = normalizePayload(req.body);
    const error = validate(payload);
    if (error) return res.status(400).json({ success: false, message: error });
    const guideline = await Guideline.findByIdAndUpdate(req.params.id, { ...payload, updatedBy: req.user?._id || null }, { new: true, runValidators: true });
    if (!guideline) return res.status(404).json({ success: false, message: 'ไม่พบหัวข้อ Guidelines' });
    res.json({ success: true, guideline, message: 'บันทึก Guidelines แล้ว' });
  } catch (error) {
    console.error('Update guideline:', error);
    res.status(500).json({ success: false, message: 'ไม่สามารถบันทึก Guidelines ได้' });
  }
};

exports.deleteGuideline = async (req, res) => {
  try {
    const guideline = await Guideline.findByIdAndDelete(req.params.id);
    if (!guideline) return res.status(404).json({ success: false, message: 'ไม่พบหัวข้อ Guidelines' });
    res.json({ success: true, message: 'ลบหัวข้อ Guidelines แล้ว' });
  } catch (error) {
    console.error('Delete guideline:', error);
    res.status(500).json({ success: false, message: 'ไม่สามารถลบ Guidelines ได้' });
  }
};
