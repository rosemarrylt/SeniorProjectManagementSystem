/**
 * Frontend workflow definitions aligned with backend/config/projectPhases.js.
 * Legacy projects without projectPart default to Part 1.
 */
export const PROJECT_PHASES = {
  part1: [
    'proposal',
    'progress1',
    'progress2',
    'finalPresentation',
    'finalDocumentation',
  ],
  part2: [
    'progress1',
    'progress2',
    'progress3',
    'finalPresentation',
    'finalDocumentation',
  ],
}

export const PHASE_LABELS = {
  proposal: 'Proposal Evaluation',
  progress1: 'Progress 1',
  progress2: 'Progress 2',
  progress3: 'Progress 3',
  finalPresentation: 'Final Presentation',
  finalDocumentation: 'Final Documentation',
}

export function getProjectPart(projectOrPart) {
  const rawPart = typeof projectOrPart === 'string'
    ? projectOrPart
    : projectOrPart?.projectPart

  const normalized = String(rawPart || '')
    .toLowerCase()
    .replace(/[\\s_-]/g, '')

  return ['part2', '2', 'seniorprojectpart2'].includes(normalized)
    ? 'part2'
    : 'part1'
}

export function getProjectPhases(projectOrPart) {
  return [...PROJECT_PHASES[getProjectPart(projectOrPart)]]
}

/**
 * Match backend score limits:
 * Advisor: Proposal/Final Presentation = 10, other active phases = 20.
 * Committee: Proposal/Final Presentation = 5; other phases are not assigned.
 */
export function getPhaseMaxScore(projectOrPart, phase, role = 'advisor') {
  const part = getProjectPart(projectOrPart)
  const phases = PROJECT_PHASES[part]

  if (!phases.includes(phase)) return 0

  if (role === 'committee') {
    return ['proposal', 'finalPresentation'].includes(phase) ? 5 : 0
  }

  if (role !== 'advisor') return 0
  if (['proposal', 'finalPresentation'].includes(phase)) return 10
  if (['progress1', 'progress2', 'progress3', 'finalDocumentation'].includes(phase)) {
    return phase === 'progress3' && part !== 'part2' ? 0 : 20
  }
  return 0
}

export default {
  PROJECT_PHASES,
  PHASE_LABELS,
  getProjectPart,
  getProjectPhases,
  getPhaseMaxScore,
}
