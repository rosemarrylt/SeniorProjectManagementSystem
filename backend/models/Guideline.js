const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  url: { type: String, required: true, trim: true, maxlength: 1000 },
  type: { type: String, enum: ['template', 'example', 'reference', 'other'], default: 'template' },
}, { _id: true });

const guidelineSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 180 },
  category: { type: String, enum: ['introduction', 'process', 'evaluation', 'template', 'schedule', 'faq', 'other'], default: 'other' },
  projectPart: { type: String, enum: ['part1', 'part2', 'both'], default: 'both' },
  academicYear: { type: Number, min: 2000, max: 2100, default: null },
  semester: { type: Number, enum: [1, 2], default: null },
  content: { type: String, required: true, trim: true, maxlength: 30000 },
  resources: { type: [resourceSchema], default: [] },
  sortOrder: { type: Number, default: 0 },
  isPublished: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

guidelineSchema.index({ isPublished: 1, projectPart: 1, academicYear: 1, semester: 1, sortOrder: 1 });
module.exports = mongoose.model('Guideline', guidelineSchema);
