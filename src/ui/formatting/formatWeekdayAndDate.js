// '2026-12-21' -> 'Monday, December 21', with the year if it is not this year.

import { formatMonthAndYear } from './formatMonthAndYear.js'

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function formatWeekdayAndDate(calendarDateString) {
  const [monthName, yearText] = formatMonthAndYear(calendarDateString).split(' ')
  const weekdayName = WEEKDAY_NAMES[new Date(calendarDateString + 'T00:00:00Z').getUTCDay()]
  const isThisYear = yearText === String(new Date().getFullYear())
  return weekdayName + ', ' + monthName + ' ' + Number(calendarDateString.slice(8)) + (isThisYear ? '' : ', ' + yearText)
}
