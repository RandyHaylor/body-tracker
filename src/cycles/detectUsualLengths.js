// What the known periods say about the usual lengths, whatever was entered in
// setup. For "Calculate now" in settings. Returns { usualCycleLengthDays,
// usualPeriodLengthDays|null, countedCycles }, or null until enough cycles are
// known.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { calculateCyclePattern } from './calculateCyclePattern.js'
import { summarizeCycleLengths } from './summarizeCycleLengths.js'
import { listFinishedCycles } from './listFinishedCycles.js'

export function detectUsualLengths(cycle, todayDate) {
  const periods = cycle.periods || []
  const cyclePattern = calculateCyclePattern(periods, { ...cycle, timingMode: 'logsOnly' })
  if (!cyclePattern) return null
  const { periodLength } = summarizeCycleLengths(cycle, [], todayDate)
  const recentCyclesUsed = loadMenstrualCyclePolicyRuleValuesById('menstrual.prediction.recentCyclesUsed').count
  return {
    usualCycleLengthDays: cyclePattern.averageLength,
    usualPeriodLengthDays: periodLength ? Math.round(periodLength.averageDays) : null,
    countedCycles: Math.min(listFinishedCycles(periods, cycle).filter((oneCycle) => oneCycle.countsInAverage).length, recentCyclesUsed)
  }
}
