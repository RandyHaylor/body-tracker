// '2026-12-03' -> 'Dec 3'

const SHORT_MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatShortCalendarDate(calendarDateString) {
  const [, monthNumber, dayNumber] = calendarDateString.split('-').map(Number)
  return SHORT_MONTH_NAMES[monthNumber - 1] + ' ' + dayNumber
}
