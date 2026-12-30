// The estimated period start that a day may turn out to be, with how close it is to it:
// closeness 1 right beside it, 0 on the last day of the margin. null if there is none.
//   estimatedStarts: see listEstimatedPeriodStarts

import { countCalendarDaysBetweenDateStrings } from '../../../cycles/countCalendarDaysBetweenDateStrings.js'

export function findStartNearDate(estimatedStarts, calendarDate) {
  const nearbyStarts = estimatedStarts
    .filter((oneStart) => oneStart.earliestDate <= calendarDate && calendarDate <= oneStart.latestDate)
    .map(({ startDate, earliestDate, latestDate }) => {
      const distance = Math.abs(countCalendarDaysBetweenDateStrings(startDate, calendarDate))
      const marginDays = Math.abs(countCalendarDaysBetweenDateStrings(startDate, calendarDate < startDate ? earliestDate : latestDate))
      return { distance, closeness: marginDays > 1 ? (marginDays - distance) / (marginDays - 1) : 1 }
    })
  return nearbyStarts.sort((leftStart, rightStart) => leftStart.distance - rightStart.distance)[0] || null
}
