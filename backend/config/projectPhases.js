// Single source of truth for the two Senior Project workflows.
// Legacy projects without projectPart keep the original Part 1 workflow.
const PROJECT_PHASES = {
  part1: ["proposal", "progress1", "progress2", "finalPresentation", "finalDocumentation"],
  part2: ["progress1", "progress2", "progress3", "finalPresentation", "finalDocumentation"],
};

const EVALUATION_ONLY_PHASES = new Set(["progress1", "progress2", "progress3"]);
const PDF_PHASES = new Set(["proposal", "finalDocumentation"]);

function normalizeProjectPart(projectPart) {
  return projectPart === "part2" ? "part2" : "part1";
}

function getProjectPhases(projectOrPart) {
  const part = typeof projectOrPart === "string"
    ? normalizeProjectPart(projectOrPart)
    : normalizeProjectPart(projectOrPart?.projectPart);
  return [...PROJECT_PHASES[part]];
}

function getPhaseMaxScores(projectOrPart, phase, evaluatorRole) {
  const part = typeof projectOrPart === "string"
    ? normalizeProjectPart(projectOrPart)
    : normalizeProjectPart(projectOrPart?.projectPart);

  if (evaluatorRole === "committee") {
    return ["proposal", "finalPresentation"].includes(phase) ? 5 : null;
  }

  if (evaluatorRole !== "advisor") return null;
  if (["proposal", "finalPresentation"].includes(phase)) return 10;
  if (phase === "finalDocumentation") return 20;
  if (["progress1", "progress2"].includes(phase)) return 20;
  if (part === "part2" && phase === "progress3") return 20;
  return null;
}

module.exports = {
  PROJECT_PHASES,
  EVALUATION_ONLY_PHASES,
  PDF_PHASES,
  getProjectPhases,
  getPhaseMaxScores,
};
