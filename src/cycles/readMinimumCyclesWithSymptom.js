// In how many cycles something must fall in a phase before it goes with that
// phase: the cycle's own setting, or the default from policy.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'

export function readMinimumCyclesWithSymptom(cycle) {
  return cycle.minimumCyclesWithSymptom || loadMenstrualCyclePolicyRuleValuesById('menstrual.phaseSummary.minimumCyclesWithSymptom').count
}
