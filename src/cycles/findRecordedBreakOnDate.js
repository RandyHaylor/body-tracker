// The "Not having periods" entry that covers a day (see attachRecordedBreaks), or null.

export function findRecordedBreakOnDate(cycle, calendarDate) {
  return (cycle.recordedBreaks || []).find(
    (oneBreak) => oneBreak.startDate <= calendarDate && (oneBreak.endDate === null || oneBreak.endDate >= calendarDate)
  ) || null
}
