// How many days a period usually lasts: what the user entered, or the average of
// the known periods. Those too close together are ignored, unless there are no others.

import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { listCloseStartGroups } from './listCloseStartGroups.js'

export function readUsualPeriodLengthDays(periods, cycle) {
  const usualPeriodLengthDays = (cycle.setupAnswers || {}).usualPeriodLengthDays
  if (usualPeriodLengthDays) return usualPeriodLengthDays
  const knownPeriods = periods.filter((onePeriod) => !onePeriod.isPredicted)
  const closePeriods = new Set(listCloseStartGroups(periods, cycle).flat())
  const periodsApart = knownPeriods.filter((onePeriod) => !closePeriods.has(onePeriod))
  const knownLengths = (periodsApart.length > 0 ? periodsApart : knownPeriods)
    .map((onePeriod) => countCalendarDaysBetweenDateStrings(onePeriod.startDate, onePeriod.endDate) + 1)
  return Math.round(knownLengths.reduce((lengthSum, oneLength) => lengthSum + oneLength, 0) / knownLengths.length)
}
