// A period that starts inside a "Not having periods" entry ends it: as that day
// begins. One that began on the same day goes. Returns the new entries.

import { attachRecordedBreaks } from './attachRecordedBreaks.js'
import { findRecordedBreakOnDate } from './findRecordedBreakOnDate.js'
import { readStartOfDayAsIsoTimestamp } from './readStartOfDayAsIsoTimestamp.js'

export function endNotHavingPeriodsOnDate(cycleEntries, cycleIdentifier, periodStartDate) {
  return (cycleEntries || []).flatMap((oneEntry) => {
    const coveringBreak = findRecordedBreakOnDate(attachRecordedBreaks({ id: cycleIdentifier }, [oneEntry]), periodStartDate)
    if (!coveringBreak) return [oneEntry]
    return coveringBreak.startDate === periodStartDate ? [] : [{ ...oneEntry, until: readStartOfDayAsIsoTimestamp(periodStartDate) }]
  })
}
