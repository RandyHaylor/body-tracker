// The moment a calendar date begins where the user is, as an ISO timestamp.

export function readStartOfDayAsIsoTimestamp(calendarDateString) {
  const [yearNumber, monthNumber, dayNumber] = calendarDateString.split('-').map(Number)
  return new Date(yearNumber, monthNumber - 1, dayNumber).toISOString()
}
