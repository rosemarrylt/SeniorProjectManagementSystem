const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Project = require("../models/Project");
const { hasRole } = require("../utils/userRoles");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 50;

const EXCLUDED_PROJECT_STATUSES = ["cancelled", "rejected"];

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toPositiveInt = (value, fallback, max = Number.MAX_SAFE_INTEGER) => {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
};

// Shared pipeline starting directly from Project with embedded submissions
const baseArchivePipeline = ({ publishedOnly = true } = {}) => [
  { $match: { status: { $nin: EXCLUDED_PROJECT_STATUSES } } },
  ...(publishedOnly ? [{ $match: { "archive.published": { $ne: false } } }] : []),
  {
    $addFields: {
      finalDocSub: {
        $first: {
          $filter: {
            input: { $ifNull: ["$submissions", []] },
            as: "s",
            cond: {
              $and: [
                { $eq: ["$$s.phase", "finalDocumentation"] },
                { $eq: ["$$s.status", "approved"] },
              ],
            },
          },
        },
      },
    },
  },
  { $match: { finalDocSub: { $ne: null } } },
  {
    $addFields: {
      currentVer: {
        $ifNull: [
          {
            $first: {
              $filter: {
                input: "$finalDocSub.versions",
                as: "v",
                cond: { $eq: ["$$v.version", "$finalDocSub.currentVersion"] },
              },
            },
          },
          { $last: "$finalDocSub.versions" },
        ],
      },
    },
  },
  { $match: { "currentVer.file.fileUrl": { $type: "string", $ne: "" } } },
  {
    $lookup: {
      from: "users",
      localField: "advisor",
      foreignField: "_id",
      as: "advisorDoc",
    },
  },
  { $addFields: { advisorDoc: { $first: "$advisorDoc" } } },
  {
    $addFields: {
      advisorName: {
        $trim: {
          input: {
            $concat: [
              { $ifNull: ["$advisorDoc.firstName", ""] },
              " ",
              { $ifNull: ["$advisorDoc.lastName", ""] },
            ],
          },
        },
      },
    },
  },
];

// ==========================================
// GET /api/archive?q=&year=&page=&limit=
// ==========================================
exports.listArchive = async (req, res) => {
  try {
    const page = toPositiveInt(req.query.page, 1);
    const limit = toPositiveInt(req.query.limit, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
    const q = String(req.query.q || "").trim().slice(0, 100);
    const year = Number.parseInt(req.query.year, 10);

    const filters = {};
    if (Number.isFinite(year)) filters.academicYear = year;
    if (q) {
      const rx = new RegExp(escapeRegex(q), "i");
      filters.$or = [
        { projectNameEN: rx },
        { projectNameTH: rx },
        { advisorName: rx },
      ];
    }

    const [result, yearRows] = await Promise.all([
      Project.aggregate([
        ...baseArchivePipeline(),
        ...(Object.keys(filters).length ? [{ $match: filters }] : []),
        {
          $facet: {
            items: [
              { $sort: { academicYear: -1, createdAt: -1, _id: -1 } },
              { $skip: (page - 1) * limit },
              { $limit: limit },
              {
                $project: {
                  _id: 0,
                  id: "$_id",
                  titleEN: "$projectNameEN",
                  titleTH: "$projectNameTH",
                  year: "$academicYear",
                  semester: "$semester",
                  degreeProgram: "$degreeProgram",
                  major: "$major",
                  advisor: "$advisorName",
                  abstract: "$description",
                },
              },
            ],
            total: [{ $count: "count" }],
          },
        },
      ]),
      Project.aggregate([
        ...baseArchivePipeline(),
        { $group: { _id: "$academicYear" } },
        { $sort: { _id: -1 } },
      ]),
    ]);

    const facet = result[0] || { items: [], total: [] };
    const total = facet.total[0]?.count || 0;

    return res.status(200).json({
      success: true,
      data: facet.items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
      years: yearRows.map((row) => row._id).filter((value) => Number.isFinite(value)),
    });
  } catch (error) {
    console.error("List archive error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load the project archive.",
    });
  }
};

// ==========================================
// GET /api/archive/:projectId/paper
// ==========================================
exports.downloadPaper = async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({ success: false, message: "Invalid project ID." });
    }

    const isAdmin = Boolean(req.user && hasRole(req.user, "admin"));

    const [entry] = await Project.aggregate([
      ...baseArchivePipeline({ publishedOnly: !isAdmin }),
      { $match: { _id: new mongoose.Types.ObjectId(projectId) } },
      { $limit: 1 },
      {
        $project: {
          fileUrl: "$currentVer.file.fileUrl",
          title: "$projectNameEN",
        },
      },
    ]);

    if (!entry) {
      return res.status(404).json({ success: false, message: "Paper not found in the archive." });
    }

    const filePath = path.join(UPLOAD_DIR, path.basename(String(entry.fileUrl)));
    if (!filePath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: "The paper file is no longer available." });
    }

    const safeName = String(entry.title || "paper")
      .replace(/[^A-Za-z0-9._-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 80) || "paper";

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${safeName}.pdf"`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    return res.sendFile(filePath);
  } catch (error) {
    console.error("Download archive paper error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to open the paper.",
    });
  }
};

// ==========================================
// ADMIN: GET /api/archive/admin?q=
// ==========================================
exports.listForAdmin = async (req, res) => {
  try {
    const q = String(req.query.q || "").trim().slice(0, 100);
    const rx = q ? new RegExp(escapeRegex(q), "i") : null;

    const items = await Project.aggregate([
      ...baseArchivePipeline({ publishedOnly: false }),
      ...(rx
        ? [{
            $match: {
              $or: [
                { projectNameEN: rx },
                { projectNameTH: rx },
                { advisorName: rx },
              ],
            },
          }]
        : []),
      { $sort: { academicYear: -1, createdAt: -1, _id: -1 } },
      { $limit: 500 },
      {
        $project: {
          _id: 0,
          id: "$_id",
          titleEN: "$projectNameEN",
          titleTH: "$projectNameTH",
          year: "$academicYear",
          semester: "$semester",
          advisor: "$advisorName",
          published: { $ne: ["$archive.published", false] },
          publishedAt: "$archive.publishedAt",
        },
      },
    ]);

    return res.status(200).json({ success: true, data: items });
  } catch (error) {
    console.error("Admin list archive error:", error);
    return res.status(500).json({ success: false, message: "Failed to load archive management data." });
  }
};

// ==========================================
// ADMIN: PATCH /api/archive/admin/:projectId
// ==========================================
exports.setPublished = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { published } = req.body || {};

    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({ success: false, message: "Invalid project ID." });
    }
    if (typeof published !== "boolean") {
      return res.status(400).json({ success: false, message: "published must be true or false." });
    }

    const [eligible] = await Project.aggregate([
      ...baseArchivePipeline({ publishedOnly: false }),
      { $match: { _id: new mongoose.Types.ObjectId(projectId) } },
      { $limit: 1 },
      { $project: { _id: 1 } },
    ]);
    if (!eligible) {
      return res.status(409).json({
        success: false,
        message: "This project cannot be published until its Final Documentation is evaluated and approved.",
      });
    }

    const project = await Project.findByIdAndUpdate(
      projectId,
      {
        $set: {
          "archive.published": published,
          "archive.publishedAt": published ? new Date() : null,
          "archive.publishedBy": published ? req.user._id : null,
        },
      },
      { new: true }
    ).select("archive");

    return res.status(200).json({
      success: true,
      data: {
        id: projectId,
        published: Boolean(project?.archive?.published),
        publishedAt: project?.archive?.publishedAt || null,
      },
    });
  } catch (error) {
    console.error("Set archive published error:", error);
    return res.status(500).json({ success: false, message: "Failed to update archive publication." });
  }
};