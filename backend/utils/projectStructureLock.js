const Project = require("../models/Project");

/** A project is immutable once any evaluator has saved a score on any phase/version. */
const hasAnySavedScore = async (projectId) => {
  const scoredProject = await Project.exists({
    _id: projectId,
    "submissions.versions.evaluations.0": { $exists: true },
  });
  return Boolean(scoredProject);
};

const isProjectStructureLocked = async (project) => {
  if (!project) return false;
  if (project.structureLocked) return true;
  const hasScore = await hasAnySavedScore(project._id);
  if (hasScore) {
    await Project.updateOne(
      { _id: project._id, structureLocked: { $ne: true } },
      { $set: { structureLocked: true, structureLockedAt: new Date(), structureLockedByRole: "legacy-evaluation" } }
    );
    project.structureLocked = true;
  }
  return hasScore;
};

const lockProjectStructure = async (projectId, evaluator, evaluatorRole) => {
  const lockedAt = new Date();
  await Project.updateOne(
    { _id: projectId, structureLocked: { $ne: true } },
    {
      $set: {
        structureLocked: true,
        structureLockedAt: lockedAt,
        structureLockedBy: evaluator || null,
        structureLockedByRole: evaluatorRole || "evaluator",
      },
    }
  );
};

const lockMessage = "Project members and evaluator assignments are locked because an evaluation score has already been saved.";

module.exports = {
  hasAnySavedScore,
  isProjectStructureLocked,
  lockProjectStructure,
  lockMessage,
};