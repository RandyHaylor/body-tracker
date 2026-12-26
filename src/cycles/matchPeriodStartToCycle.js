// Whether a period starting on this day fits the cycle without asking, and
// which predicted periods before it then stay. Returns { fits, keptPredictions }.
// Counted from the latest period, known or predicted: if the start fits from a
// predicted one, that one and those before it stay. If it only fits from the
// known one, the real period replaces the predictions. Never past the days the
// app predicts ahead: that is a break.

import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { findOpenBreak } from './findOpenBreak.js'
import { predictPeriodsAhead } from './predictPeriodsAhead.js'
import { readAcceptedCycleLengths } from './readAcceptedCycleLengths.js'
import { readPredictAheadDays } from './readPredictAheadDays.js'

export function matchPeriodStartToCycle(startDate, cycle) {
  const doesNotFit = { fits: false, keptPredictions: [] }
  const { minimumDays, maximumDays } = readAcceptedCycleLengths(cycle)
  const checkLength = (earlierDate, laterDate) => {
    const lengthDays = countCalendarDaysBetweenDateStrings(earlierDate, laterDate)
    return lengthDays >= minimumDays && lengthDays <= maximumDays
  }
  // A stored prediction gives way to a real period close to it.
  const periods = (cycle.periods || []).filter((onePeriod) => !onePeriod.isPredicted
    || Math.abs(countCalendarDaysBetweenDateStrings(onePeriod.startDate, startDate)) >= minimumDays)
  const previousPeriod = periods.filter((onePeriod) => onePeriod.startDate < startDate).pop()
  const nextPeriod = periods.find((onePeriod) => onePeriod.startDate > startDate)
  if (nextPeriod) {
    const fits = checkLength(startDate, nextPeriod.startDate) && (!previousPeriod || checkLength(previousPeriod.startDate, startDate))
    return fits ? { fits, keptPredictions: [] } : doesNotFit
  }
  const openBreak = findOpenBreak(cycle)
  if (!previousPeriod || (openBreak && startDate >= openBreak.startDate)) return doesNotFit

  if (countCalendarDaysBetweenDateStrings(previousPeriod.startDate, startDate) <= readPredictAheadDays(cycle)) {
    const predictedPeriods = predictPeriodsAhead(periods, cycle).filter((onePeriod) => onePeriod.startDate < startDate)
    for (let lastKeptIndex = predictedPeriods.length - 1; lastKeptIndex >= 0; lastKeptIndex--) {
      if (checkLength(predictedPeriods[lastKeptIndex].startDate, startDate)) {
        return { fits: true, keptPredictions: predictedPeriods.slice(0, lastKeptIndex + 1) }
      }
    }
  }
  return checkLength(previousPeriod.startDate, startDate) ? { fits: true, keptPredictions: [] } : doesNotFit
}
