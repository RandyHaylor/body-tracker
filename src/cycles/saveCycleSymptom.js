// What to store after the person logged or changed one symptom. Flow that is
// period-related makes its day a period day, by the same rule as a tap on the day
// (see togglePeriodDay); without it the period days stay as they are.
//   pickedSymptom: { item, value, note?, when, isPeriodRelated?, editedEntryId? }
// Returns { periods, cycleEntries }, to replace the ones of the cycle and user data.

import { buildCycleEntryFromPickedReading } from './buildCycleEntryFromPickedReading.js'
import { convertIsoTimestampToLocalCalendarDateString } from './convertIsoTimestampToLocalCalendarDateString.js'
import { listSpottingDates } from './listSpottingDates.js'
import { saveMarkedDays } from './saveMarkedDays.js'
import { togglePeriodDay } from './togglePeriodDay.js'

export function saveCycleSymptom(cycle, cycleEntries, pickedSymptom, { generateIdentifier, currentTime }) {
  const { item, value, note, when, isPeriodRelated, editedEntryId } = pickedSymptom
  const formerEntry = cycleEntries.find((oneEntry) => oneEntry.id === editedEntryId)
  const builtEntry = buildCycleEntryFromPickedReading({
    generateIdentifier: () => editedEntryId || generateIdentifier(),
    cycleIdentifier: cycle.id, readingItem: item, readingValue: value, readingTiming: 'specific', whenIsoTimestamp: when, noteText: note,
    recordedAtIsoTimestamp: formerEntry ? formerEntry.recordedAt : currentTime
  })
  const changedEntries = formerEntry
    ? cycleEntries.map((oneEntry) => (oneEntry === formerEntry ? { ...builtEntry, ...(formerEntry.changed ? { changed: formerEntry.changed } : {}) } : oneEntry))
    : cycleEntries.concat([builtEntry])

  const periods = cycle.periods || []
  const symptomDate = convertIsoTimestampToLocalCalendarDateString(when)
  const isPeriodDay = periods.some(({ startDate, endDate }) => startDate <= symptomDate && symptomDate <= endDate)
  if (!isPeriodRelated || isPeriodDay) return { periods, cycleEntries: changedEntries }
  return saveMarkedDays(cycle, changedEntries, {
    periods: togglePeriodDay(periods, symptomDate), spottingDates: listSpottingDates(changedEntries, cycle.id)
  }, { generateIdentifier, currentTime })
}
