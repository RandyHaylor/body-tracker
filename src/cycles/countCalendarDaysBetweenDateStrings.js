// Whole calendar days from one 'YYYY-MM-DD' date to a later one
// (negative if the second is earlier). Pure date arithmetic, no time zones.

function convertCalendarDateStringToUtcDayNumber(calendarDateString) {
  const [yearPart, monthPart, dayPart] = calendarDateString.split('-').map(Number)
  return Date.UTC(yearPart, monthPart - 1, dayPart) / 86400000
}

export function countCalendarDaysBetweenDateStrings(earlierCalendarDateString, laterCalendarDateString) {
  return convertCalendarDateStringToUtcDayNumber(laterCalendarDateString)
    - convertCalendarDateStringToUtcDayNumber(earlierCalendarDateString)
}
