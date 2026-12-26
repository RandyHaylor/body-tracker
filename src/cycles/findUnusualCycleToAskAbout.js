// After a period was added: whether the cycle leading up to it was so much
// shorter or longer than usual that the user should be asked if it was unusual.
// Returns { periodStartDate, lengthDays, usualLengthDays } or null.
//   - Asked outside the recommended range around the usual length, unless the
//     shortest and longest the user entered in setup give more room.
//   - Not for cycles that do not count anyway.
//   cycleBefore: the cycle before the period was added; its usual length counts.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { calculateCyclePattern } from './calculateCyclePattern.js'
import { listFinishedCycles } from './listFinishedCycles.js'

export function findUnusualCycleToAskAbout(cycleBefore, { periods, breaks }, periodStartDate) {
  const cyclePattern = calculateCyclePattern(cycleBefore.periods || [], cycleBefore)
  const finishedCycle = listFinishedCycles(periods, { ...cycleBefore, breaks })
    .find((oneCycle) => oneCycle.nextStartDate === periodStartDate)
  if (!cyclePattern || !finishedCycle || !finishedCycle.countsInAverage) return null

  const usualLengthDays = cyclePattern.averageLength
  const { percent } = loadMenstrualCyclePolicyRuleValuesById('menstrual.outlier.percentFromUsual')
  const { shortestCycleDays, longestCycleDays } = cycleBefore.setupAnswers || {}
  const shortestExpected = Math.min(usualLengthDays * (1 - percent / 100), shortestCycleDays || Infinity)
  const longestExpected = Math.max(usualLengthDays * (1 + percent / 100), longestCycleDays || 0)
  const { lengthDays } = finishedCycle
  if (lengthDays >= shortestExpected && lengthDays <= longestExpected) return null
  return { periodStartDate, lengthDays, usualLengthDays }
}
