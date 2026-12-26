// The shortest and longest time between two period starts that is accepted as
// one cycle, { minimumDays, maximumDays }: the cycle's own setting, or the
// default from policy. One pair of numbers for everything: which cycles count,
// and when logged flow is a period without asking (user, 2026-12-24).

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'

export function readAcceptedCycleLengths(cycle) {
  const { minimumDays, maximumDays } = loadMenstrualCyclePolicyRuleValuesById('menstrual.cycle.acceptedLengthDays')
  return cycle.acceptedCycleLengths || { minimumDays, maximumDays }
}
