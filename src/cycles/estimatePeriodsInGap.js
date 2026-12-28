// The periods that may be missing between two known ones that are further apart
// than the longest cycle that counts, spread evenly (user, 2026-12-27). As many as
// bring the cycles closest to the usual length, or with none known as few as
// possible, with every cycle inside the accepted lengths.
// None falls inside "Not having periods".
// None ([]): nothing is missing, no even spread fits, estimates are off, or the
// gap is longer than the app estimates ahead. That is a break.
//   periods: the known periods up to the gap; the last one starts it
// Returns periods to store, marked predicted.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { calculateCyclePattern } from './calculateCyclePattern.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { findRecordedBreakOnDate } from './findRecordedBreakOnDate.js'
import { readAcceptedCycleLengths } from './readAcceptedCycleLengths.js'
import { readPredictAheadDays } from './readPredictAheadDays.js'
import { readUsualPeriodLengthDays } from './readUsualPeriodLengthDays.js'

function pickCycleCount(gapDays, cyclePattern, { minimumDays, maximumDays }) {
  const possibleCounts = []
  for (let cycleCount = 2; Math.floor(gapDays / cycleCount) >= minimumDays; cycleCount++) {
    if (Math.ceil(gapDays / cycleCount) <= maximumDays) possibleCounts.push(cycleCount)
  }
  if (possibleCounts.length === 0 || !cyclePattern) return possibleCounts[0] || null
  const measureDifference = (cycleCount) => Math.abs(gapDays / cycleCount - cyclePattern.averageLength)
  return possibleCounts.reduce((bestCount, oneCount) => (measureDifference(oneCount) < measureDifference(bestCount) ? oneCount : bestCount))
}

export function estimatePeriodsInGap(periods, laterStartDate, cycle) {
  const earlierStartDate = periods[periods.length - 1].startDate
  const gapDays = countCalendarDaysBetweenDateStrings(earlierStartDate, laterStartDate)
  const acceptedLengths = readAcceptedCycleLengths(cycle)
  if (cycle.predictionsAreShown === false || gapDays <= acceptedLengths.maximumDays || gapDays > readPredictAheadDays(cycle)) return []
  const cycleCount = pickCycleCount(gapDays, calculateCyclePattern(periods, cycle), acceptedLengths)
  if (!cycleCount) return []

  const periodLengthDays = readUsualPeriodLengthDays(periods, cycle)
  const daysAroundRemovedEstimate = loadMenstrualCyclePolicyRuleValuesById('menstrual.prediction.daysAroundRemovedEstimate').days
  return Array.from({ length: cycleCount - 1 }, (unusedValue, estimateIndex) => (
    addCalendarDaysToDateString(earlierStartDate, Math.round(gapDays * (estimateIndex + 1) / cycleCount))
  ))
    .filter((startDate) => !findRecordedBreakOnDate(cycle, startDate))
    // The user removed the estimate for about this day before.
    .filter((startDate) => !(cycle.removedPredictions || []).some(
      (oneDate) => Math.abs(countCalendarDaysBetweenDateStrings(oneDate, startDate)) < daysAroundRemovedEstimate
    ))
    .map((startDate) => ({
      startDate, endDate: addCalendarDaysToDateString(startDate, periodLengthDays - 1),
      startIsSetByUser: false, endIsSetByUser: false, isPredicted: true
    }))
}
