// How many days past the last known period to predict: the cycle's own setting,
// or the default from policy.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'

export function readPredictAheadDays(cycle) {
  return cycle.predictAheadDays || loadMenstrualCyclePolicyRuleValuesById('menstrual.prediction.daysAhead').days
}
