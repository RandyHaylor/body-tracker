// Every calendar date with logged flow in one cycle, sorted, without repeats
// ('YYYY-MM-DD', local calendar). A time range counts every day in it.
// Spotting, flow "none", other items and other cycles are ignored.
//   areNotPartOfPeriod: true for the flow the user marked as not part of a period;
//   it is evidence for none, so it is left out otherwise.

import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { convertIsoTimestampToLocalCalendarDateString } from './convertIsoTimestampToLocalCalendarDateString.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'

function listCalendarDatesOfReading(cycleEntry) {
  const firstDate = convertIsoTimestampToLocalCalendarDateString(cycleEntry.when)
  if (cycleEntry.timing !== 'range' || !cycleEntry.until) return [firstDate]
  const extraDayCount = countCalendarDaysBetweenDateStrings(
    firstDate, convertIsoTimestampToLocalCalendarDateString(cycleEntry.until)
  )
  return Array.from({ length: Math.max(extraDayCount, 0) + 1 }, (unusedValue, dayIndex) => addCalendarDaysToDateString(firstDate, dayIndex))
}

export function listFlowDatesFromCycleEntries(cycleEntries, cycleIdentifier, { areNotPartOfPeriod = false } = {}) {
  const flowDates = (cycleEntries || [])
    .filter((oneEntry) => oneEntry
      && oneEntry.cycleId === cycleIdentifier
      && oneEntry.item === 'flow'
      && oneEntry.value
      && oneEntry.value !== 'none'
      && Boolean(oneEntry.isNotPartOfPeriod) === areNotPartOfPeriod)
    .flatMap(listCalendarDatesOfReading)
  return Array.from(new Set(flowDates)).sort()
}
