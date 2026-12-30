// How many days a period usually lasts: what the user entered, or the average of
// the periods whose days were marked, or null with neither. Those too close together are
// ignored, and so is the latest one, which may still go on, unless there are no others.

import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { listCloseStartGroups } from './listCloseStartGroups.js'

export function readUsualPeriodLengthDays(periods, cycle) {
  const usualPeriodLengthDays = (cycle.setupAnswers || {}).usualPeriodLengthDays
  if (usualPeriodLengthDays) return usualPeriodLengthDays
  const knownPeriods = periods.filter((onePeriod) => onePeriod.endIsSetByUser)
  const closePeriods = new Set(listCloseStartGroups(periods, cycle).flat())
  const periodsApart = knownPeriods.filter((onePeriod) => !closePeriods.has(onePeriod) && onePeriod !== periods.at(-1))
  if (knownPeriods.length === 0) return null
  const knownLengths = (periodsApart.length > 0 ? periodsApart : knownPeriods)
    .map((onePeriod) => countCalendarDaysBetweenDateStrings(onePeriod.startDate, onePeriod.endDate) + 1)
  return Math.round(knownLengths.reduce((lengthSum, oneLength) => lengthSum + oneLength, 0) / knownLengths.length)
}
