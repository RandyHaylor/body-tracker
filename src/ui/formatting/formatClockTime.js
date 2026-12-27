// ISO timestamp -> '8:45 AM' in the user's own time zone and way of writing times.

export function formatClockTime(isoTimestamp) {
  return new Date(isoTimestamp).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}
