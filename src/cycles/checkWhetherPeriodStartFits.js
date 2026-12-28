// Whether a period starting on this day fits the cycle without asking: within the
// accepted lengths from the periods beside it, or, after the last one, with
// estimated periods in between (see estimatePeriodsInGap). Never past the days
// the app estimates ahead: that is a break. Never while the user is not having
// periods.

import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { estimatePeriodsInGap } from './estimatePeriodsInGap.js'
import { findRecordedBreakOnDate } from './findRecordedBreakOnDate.js'
import { readAcceptedCycleLengths } from './readAcceptedCycleLengths.js'

export function checkWhetherPeriodStartFits(startDate, cycle) {
  if (findRecordedBreakOnDate(cycle, startDate)) return false
  const { minimumDays, maximumDays } = readAcceptedCycleLengths(cycle)
  const checkLength = (earlierDate, laterDate) => {
    const lengthDays = countCalendarDaysBetweenDateStrings(earlierDate, laterDate)
    return lengthDays >= minimumDays && lengthDays <= maximumDays
  }
  // A stored prediction gives way to a real period close to it.
  const periods = (cycle.periods || []).filter((onePeriod) => !onePeriod.isPredicted
    || Math.abs(countCalendarDaysBetweenDateStrings(onePeriod.startDate, startDate)) >= minimumDays)
  const earlierPeriods = periods.filter((onePeriod) => onePeriod.startDate < startDate)
  const previousPeriod = earlierPeriods[earlierPeriods.length - 1]
  const nextPeriod = periods.find((onePeriod) => onePeriod.startDate > startDate)
  if (nextPeriod) {
    return checkLength(startDate, nextPeriod.startDate) && (!previousPeriod || checkLength(previousPeriod.startDate, startDate))
  }
  if (!previousPeriod) return false
  return checkLength(previousPeriod.startDate, startDate) || estimatePeriodsInGap(earlierPeriods, startDate, cycle).length > 0
}
