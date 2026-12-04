// Legacy CommonJS compatibility wrapper. The canonical backend workflow lives in
// ../config/projectPhases.js; this module intentionally re-exports it so that
// any future backend import cannot fail under the backend CommonJS runtime.
const phases = require('../config/projectPhases');

const PHASE_LABELS = {
  proposal: 'Proposal',
  progress1: 'Progress 1',
  progress2: 'Progress 2',
  progress3: 'Progress 3',
  finalPresentation: 'Final Presentation',
  finalDocumentation: 'Final Documentation',
};

module.exports = { ...phases, PHASE_LABELS };
