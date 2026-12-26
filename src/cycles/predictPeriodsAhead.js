// The periods the app predicts after the last known one, oldest first:
//   { startDate, endDate, earliestDate, latestDate }
// Worked out every time, as many days ahead as the setting says. One becomes a
// stored period, still marked predicted, only when the next real period fits
// after it (see addConfirmedPeriod).
// Predictions the user removed (cycle.removedPredictions) are left out, even if
// their dates have shifted a little since. None while the user is not having
// periods.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { findOpenBreak } from './findOpenBreak.js'
import { predictNextPeriodRange } from './predictNextPeriodRange.js'
import { readPredictAheadDays } from './readPredictAheadDays.js'

function findPeriodLengthDays(periods, cycle) {
  const usualPeriodLengthDays = (cycle.setupAnswers || {}).usualPeriodLengthDays
  if (usualPeriodLengthDays) return usualPeriodLengthDays
  const knownLengths = periods
    .filter((onePeriod) => !onePeriod.isPredicted)
    .map((onePeriod) => countCalendarDaysBetweenDateStrings(onePeriod.startDate, onePeriod.endDate) + 1)
  return Math.round(knownLengths.reduce((lengthSum, oneLength) => lengthSum + oneLength, 0) / knownLengths.length)
}

export function predictPeriodsAhead(periods, cycle) {
  if (cycle.predictionsAreShown === false || periods.length === 0) return []
  const nextPrediction = predictNextPeriodRange(periods, cycle)
  if (!nextPrediction) return []

  const lastStartDate = periods[periods.length - 1].startDate
  const countDaysAhead = (oneDate) => countCalendarDaysBetweenDateStrings(lastStartDate, oneDate)
  const cycleLengthDays = countDaysAhead(nextPrediction.expectedDate)
  const periodLengthDays = findPeriodLengthDays(periods, cycle)
  const predictAheadDays = readPredictAheadDays(cycle)
  const openBreak = findOpenBreak(cycle)
  const minimumDaysBetweenStarts = loadMenstrualCyclePolicyRuleValuesById('menstrual.period.minimumDaysBetweenStarts').days

  const predictedPeriods = []
  for (let daysAhead = cycleLengthDays; daysAhead <= predictAheadDays; daysAhead += cycleLengthDays) {
    const startDate = addCalendarDaysToDateString(lastStartDate, daysAhead)
    if (openBreak && startDate >= openBreak.startDate) break
    const isRemoved = (cycle.removedPredictions || []).some(
      (oneDate) => Math.abs(countCalendarDaysBetweenDateStrings(oneDate, startDate)) < minimumDaysBetweenStarts
    )
    if (isRemoved || startDate <= periods[periods.length - 1].endDate) continue
    predictedPeriods.push({
      startDate,
      endDate: addCalendarDaysToDateString(startDate, periodLengthDays - 1),
      earliestDate: addCalendarDaysToDateString(startDate, countDaysAhead(nextPrediction.earliestDate) - cycleLengthDays),
      latestDate: addCalendarDaysToDateString(startDate, countDaysAhead(nextPrediction.latestDate) - cycleLengthDays)
    })
  }
  return predictedPeriods
}
