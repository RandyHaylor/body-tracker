// Which policy explanation is true for an estimated phase (see
// listCyclePhases). Follicular and luteal are counted back from the next
// period. Menstrual days are estimated because the whole period is predicted,
// or because the period goes on for the length the user entered.

import { pickNextPeriodExplanationId } from './pickNextPeriodExplanationId.js'

export function pickPhaseExplanationId(phaseType, periodIsPredicted, cycle) {
  if (phaseType !== 'menstrual') return 'phases'
  return periodIsPredicted ? pickNextPeriodExplanationId(cycle) : 'periodDays'
}
