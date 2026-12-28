// Predicts the next period start as a range, from the person's usual cycle (see
// calculateCyclePattern). Only for saying when to expect a period: whether
// logged flow IS one is decided by checkWhetherPeriodStartFits.
// Returns null when no usual cycle is known yet, else
// { expectedDate, earliestDate, latestDate }.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { calculateCyclePattern } from './calculateCyclePattern.js'

export function predictNextPeriodRange(periods, cycle) {
  const cyclePattern = calculateCyclePattern(periods, cycle)
  if (!cyclePattern) return null
  const { averageLength, knownLengths } = cyclePattern
  const minimumDaysEitherSide =
    loadMenstrualCyclePolicyRuleValuesById('menstrual.prediction.minimumDaysEitherSide').days
  const lastStartDate = periods[periods.length - 1].startDate
  return {
    expectedDate: addCalendarDaysToDateString(lastStartDate, averageLength),
    earliestDate: addCalendarDaysToDateString(lastStartDate, Math.min(averageLength - minimumDaysEitherSide, ...knownLengths)),
    latestDate: addCalendarDaysToDateString(lastStartDate, Math.max(averageLength + minimumDaysEitherSide, ...knownLengths))
  }
}
