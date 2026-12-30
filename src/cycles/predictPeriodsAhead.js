// The periods the app predicts after the last known one, oldest first:
//   { startDate, endDate, earliestDate, latestDate }
// Worked out every time, as many days ahead as the setting says, and never
// stored. None from the day "Not having periods"
// stops them (see findBlockingBreak).

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { findBlockingBreak } from './findBlockingBreak.js'
import { predictNextPeriodRange } from './predictNextPeriodRange.js'
import { readPredictAheadDays } from './readPredictAheadDays.js'
import { readUsualPeriodLengthDays } from './readUsualPeriodLengthDays.js'

export function predictPeriodsAhead(periods, cycle) {
  if (cycle.predictionsAreShown === false || periods.length === 0) return []
  const nextPrediction = predictNextPeriodRange(periods, cycle)
  if (!nextPrediction) return []

  const lastStartDate = periods[periods.length - 1].startDate
  const countDaysAhead = (oneDate) => countCalendarDaysBetweenDateStrings(lastStartDate, oneDate)
  const cycleLengthDays = countDaysAhead(nextPrediction.expectedDate)
  const periodLengthDays = readUsualPeriodLengthDays(periods, cycle)
  const predictAheadDays = readPredictAheadDays(cycle)
  const blockingBreak = findBlockingBreak(periods, cycle)

  const predictedPeriods = []
  for (let daysAhead = cycleLengthDays; daysAhead <= predictAheadDays; daysAhead += cycleLengthDays) {
    const startDate = addCalendarDaysToDateString(lastStartDate, daysAhead)
    if (blockingBreak && startDate >= blockingBreak.startDate) break
    if (startDate <= periods[periods.length - 1].endDate) continue
    predictedPeriods.push({
      startDate,
      endDate: addCalendarDaysToDateString(startDate, (periodLengthDays || 1) - 1),
      earliestDate: addCalendarDaysToDateString(startDate, countDaysAhead(nextPrediction.earliestDate) - cycleLengthDays),
      latestDate: addCalendarDaysToDateString(startDate, countDaysAhead(nextPrediction.latestDate) - cycleLengthDays)
    })
  }
  return predictedPeriods
}
