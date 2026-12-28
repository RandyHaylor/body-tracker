// When a record was changed, in UTC with milliseconds. Always later than the version
// that was changed, also with a clock that is behind: otherwise the change would
// lose against the version the user was looking at.
//   formerChangeTime: of that version; undefined for a new record

export function readNextChangeTime(formerChangeTime, currentTime) {
  const earliestTime = formerChangeTime ? new Date(formerChangeTime).getTime() + 1 : 0
  return new Date(Math.max(new Date(currentTime).getTime(), earliestTime)).toISOString()
}
