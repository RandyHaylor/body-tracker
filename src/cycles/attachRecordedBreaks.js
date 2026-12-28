// A cycle together with the days of its "Not having periods" entries, for working
// things out. Never stored: the entries are.
//   recordedBreaks: [{ startDate, endDate (its last day; null: no end yet) }], by date

import notHavingPeriods from '../policy/notHavingPeriods.json' with { type: 'json' }
import { convertIsoTimestampToLocalCalendarDateString } from './convertIsoTimestampToLocalCalendarDateString.js'

// One that ends as a day begins does not cover that day.
function readLastDate(isoTimestamp) {
  return convertIsoTimestampToLocalCalendarDateString(new Date(new Date(isoTimestamp).getTime() - 1).toISOString())
}

export function attachRecordedBreaks(cycle, cycleEntries) {
  return {
    ...cycle,
    recordedBreaks: (cycleEntries || [])
      .filter((oneEntry) => oneEntry && oneEntry.item === notHavingPeriods.item && oneEntry.cycleId === cycle.id)
      .map((oneEntry) => ({
        startDate: convertIsoTimestampToLocalCalendarDateString(oneEntry.when),
        endDate: oneEntry.until ? readLastDate(oneEntry.until) : null
      }))
      .sort((leftBreak, rightBreak) => (leftBreak.startDate < rightBreak.startDate ? -1 : 1))
  }
}
