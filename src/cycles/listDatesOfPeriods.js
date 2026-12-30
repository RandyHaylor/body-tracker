// Every day of the given periods, 'YYYY-MM-DD'.

import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'

export function listDatesOfPeriods(periods) {
  return periods.flatMap(({ startDate, endDate }) => Array.from(
    { length: countCalendarDaysBetweenDateStrings(startDate, endDate) + 1 }, (unusedValue, dayIndex) => addCalendarDaysToDateString(startDate, dayIndex)
  ))
}
