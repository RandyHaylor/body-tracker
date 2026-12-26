// The person's usual cycle, used to predict periods. A plain average of the most
// recent cycles that count (see listFinishedCycles): one inside the accepted
// lengths, with a confirmed period at both ends. Odd cycles and breaks are
// simply not counted; the next period starts the cycle over.
//   timingMode 'fixed':    the entered cycle length only.
//   timingMode 'adapt':    the entered length counts as several cycles,
//                          averaged with the logged ones.
//   timingMode 'logsOnly': logged cycles only, once there are enough. The
//                          entered length is ignored, even if present.
// Returns null when nothing is known yet, else
// { averageLength, knownLengths (counted cycles and remembered extremes) }.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { listFinishedCycles } from './listFinishedCycles.js'

export function calculateCyclePattern(periods, cycle) {
  if (periods.length === 0) return null
  const setupAnswers = cycle.setupAnswers || {}
  const enteredCycleLength = cycle.timingMode === 'logsOnly' ? null : setupAnswers.usualCycleLengthDays || null
  const rememberedExtremes = [setupAnswers.shortestCycleDays, setupAnswers.longestCycleDays].filter(Boolean)
  if (cycle.timingMode === 'fixed' && enteredCycleLength) {
    return { averageLength: enteredCycleLength, knownLengths: rememberedExtremes }
  }

  const recentCyclesUsed = loadMenstrualCyclePolicyRuleValuesById('menstrual.prediction.recentCyclesUsed').count
  const countedLengths = listFinishedCycles(periods, cycle)
    .filter((oneCycle) => oneCycle.countsInAverage)
    .map((oneCycle) => oneCycle.lengthDays)
    .slice(-recentCyclesUsed)
  const minimumCycles = loadMenstrualCyclePolicyRuleValuesById('menstrual.prediction.minimumCyclesFromLogsOnly').count
  if (!enteredCycleLength && countedLengths.length < minimumCycles) return null

  const enteredLengths = enteredCycleLength
    ? Array(loadMenstrualCyclePolicyRuleValuesById('menstrual.prediction.enteredLengthWeightInCycles').count).fill(enteredCycleLength)
    : []
  const averagedLengths = enteredLengths.concat(countedLengths)
  // The remembered shortest and longest count until enough cycles are logged.
  const extremesStillCount = enteredCycleLength && countedLengths.length < recentCyclesUsed
  return {
    averageLength: Math.round(averagedLengths.reduce((lengthSum, oneLength) => lengthSum + oneLength, 0) / averagedLengths.length),
    knownLengths: countedLengths.concat(extremesStillCount ? rememberedExtremes : [])
  }
}
