// How many days a period usually lasts: what the user entered, or the average of
// the known periods.

import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'

export function readUsualPeriodLengthDays(periods, cycle) {
  const usualPeriodLengthDays = (cycle.setupAnswers || {}).usualPeriodLengthDays
  if (usualPeriodLengthDays) return usualPeriodLengthDays
  const knownLengths = periods
    .filter((onePeriod) => !onePeriod.isPredicted)
    .map((onePeriod) => countCalendarDaysBetweenDateStrings(onePeriod.startDate, onePeriod.endDate) + 1)
  return Math.round(knownLengths.reduce((lengthSum, oneLength) => lengthSum + oneLength, 0) / knownLengths.length)
}
