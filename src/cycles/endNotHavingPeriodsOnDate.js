// A period that starts inside a "Not having periods" entry ends it: as that day
// begins. The end that the user entered is kept as enteredUntil (null: none), as
// enteredEndDate is for periods. One that began on the same day goes. Returns the new
// entries.

import { attachRecordedBreaks } from './attachRecordedBreaks.js'
import { findRecordedBreakOnDate } from './findRecordedBreakOnDate.js'
import { readStartOfDayAsIsoTimestamp } from './readStartOfDayAsIsoTimestamp.js'

export function endNotHavingPeriodsOnDate(cycleEntries, cycleIdentifier, periodStartDate) {
  return (cycleEntries || []).flatMap((oneEntry) => {
    const coveringBreak = findRecordedBreakOnDate(attachRecordedBreaks({ id: cycleIdentifier }, [oneEntry]), periodStartDate)
    if (!coveringBreak) return [oneEntry]
    if (coveringBreak.startDate === periodStartDate) return []
    const { until, enteredUntil = until } = oneEntry
    return [{ ...oneEntry, until: readStartOfDayAsIsoTimestamp(periodStartDate), enteredUntil }]
  })
}
