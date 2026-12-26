// Sorts periods by start and makes each one end before the next one starts. The
// one rule every change to periods goes through, so they can never overlap.

import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'

export function keepPeriodsApart(periods) {
  const sortedPeriods = [...periods].sort((leftPeriod, rightPeriod) => (leftPeriod.startDate < rightPeriod.startDate ? -1 : 1))
  return sortedPeriods.map((onePeriod, periodIndex) => {
    const nextPeriod = sortedPeriods[periodIndex + 1]
    return nextPeriod && onePeriod.endDate >= nextPeriod.startDate
      ? { ...onePeriod, endDate: addCalendarDaysToDateString(nextPeriod.startDate, -1) }
      : onePeriod
  })
}
