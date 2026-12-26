// Converts an ISO timestamp to the user's LOCAL calendar date, 'YYYY-MM-DD'.
// Cycle days are calendar days where the user lives, not UTC days.

export function convertIsoTimestampToLocalCalendarDateString(isoTimestamp) {
  const parsedDate = new Date(isoTimestamp)
  const yearText = String(parsedDate.getFullYear())
  const monthText = String(parsedDate.getMonth() + 1).padStart(2, '0')
  const dayText = String(parsedDate.getDate()).padStart(2, '0')
  return yearText + '-' + monthText + '-' + dayText
}
