// Adds whole calendar days to a 'YYYY-MM-DD' date (negative to subtract).
// Pure date arithmetic, no time zones.

export function addCalendarDaysToDateString(calendarDateString, dayCountToAdd) {
  const [yearPart, monthPart, dayPart] = calendarDateString.split('-').map(Number)
  const shiftedDate = new Date(Date.UTC(yearPart, monthPart - 1, dayPart + dayCountToAdd))
  return shiftedDate.toISOString().slice(0, 10)
}
