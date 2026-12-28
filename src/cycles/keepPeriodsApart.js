// Sorts periods by start and makes each one end before the next one starts. The
// one rule every change to periods goes through, so they can never overlap.
// A last day the user set is not lost when it is cut: enteredEndDate keeps it, and
// it counts again when the next period is gone or starts later.

import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'

export function keepPeriodsApart(periods) {
  const sortedPeriods = [...periods].sort((leftPeriod, rightPeriod) => leftPeriod.startDate.localeCompare(rightPeriod.startDate))
  return sortedPeriods.map((onePeriod, periodIndex) => {
    const nextPeriod = sortedPeriods[periodIndex + 1]
    const { enteredEndDate, ...uncutPeriod } = onePeriod
    if (enteredEndDate) uncutPeriod.endDate = enteredEndDate
    if (!nextPeriod || uncutPeriod.endDate < nextPeriod.startDate) return enteredEndDate ? uncutPeriod : onePeriod
    const dayBeforeNext = addCalendarDaysToDateString(nextPeriod.startDate, -1)
    return {
      ...uncutPeriod,
      // Two can start on the same day, entered on two devices.
      endDate: dayBeforeNext < onePeriod.startDate ? onePeriod.startDate : dayBeforeNext,
      ...(onePeriod.endIsSetByUser ? { enteredEndDate: uncutPeriod.endDate } : {})
    }
  })
}
