// Any date in a month, '2026-12-03' -> 'December 2026'

const FULL_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

export function formatMonthAndYear(calendarDateString) {
  const [yearNumber, monthNumber] = calendarDateString.split('-').map(Number)
  return FULL_MONTH_NAMES[monthNumber - 1] + ' ' + yearNumber
}
