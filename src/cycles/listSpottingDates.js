// The spotting days of a cycle, 'YYYY-MM-DD', sorted, each once.

import { convertIsoTimestampToLocalCalendarDateString } from './convertIsoTimestampToLocalCalendarDateString.js'

export function listSpottingDates(cycleEntries, cycleIdentifier) {
  return [...new Set((cycleEntries || [])
    .filter((oneEntry) => oneEntry.cycleId === cycleIdentifier && oneEntry.item === 'spotting' && oneEntry.value !== 'no')
    .map((oneEntry) => convertIsoTimestampToLocalCalendarDateString(oneEntry.when)))].sort()
}
