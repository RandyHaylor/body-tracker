// What to store after the person marked period days and spotting days. A period is a
// record of the cycle; a spotting day is an entry without a time. A day is never both:
// a period day wins. "Not having periods" ends where a new period starts.
//   periods:       all periods of the cycle now, see togglePeriodDay
//   spottingDates: all spotting days of the cycle now
// Returns { periods, cycleEntries }, to replace the ones of the cycle and user data.

import notHavingPeriods from '../policy/notHavingPeriods.json' with { type: 'json' }
import { convertIsoTimestampToLocalCalendarDateString } from './convertIsoTimestampToLocalCalendarDateString.js'
import { endNotHavingPeriodsOnDate } from './endNotHavingPeriodsOnDate.js'
import { readStartOfDayAsIsoTimestamp } from './readStartOfDayAsIsoTimestamp.js'

export function saveMarkedDays(cycle, cycleEntries, { periods, spottingDates }, { generateIdentifier, currentTime }) {
  const isPeriodDay = (calendarDate) => periods.some(({ startDate, endDate }) => startDate <= calendarDate && calendarDate <= endDate)
  const datesToKeep = new Set(spottingDates.filter((oneDate) => !isPeriodDay(oneDate)))
  const isSpottingOfCycle = (oneEntry) => oneEntry.cycleId === cycle.id && oneEntry.item === 'spotting'
  const readDate = (oneEntry) => convertIsoTimestampToLocalCalendarDateString(oneEntry.when)

  const keptEntries = cycleEntries.filter((oneEntry) => !isSpottingOfCycle(oneEntry) || datesToKeep.has(readDate(oneEntry)))
  const storedDates = new Set(keptEntries.filter(isSpottingOfCycle).map(readDate))
  const addedEntries = [...datesToKeep].filter((oneDate) => !storedDates.has(oneDate)).sort().map((oneDate) => ({
    id: generateIdentifier(), cycleId: cycle.id, item: 'spotting', value: 'yes', timing: 'day', when: readStartOfDayAsIsoTimestamp(oneDate), recordedAt: currentTime
  }))

  const formerStartDates = new Set((cycle.periods || []).map((onePeriod) => onePeriod.startDate))
  const isBreakOfCycle = (oneEntry) => oneEntry.cycleId === cycle.id && oneEntry.item === notHavingPeriods.item
  const changedEntries = periods.filter((onePeriod) => !formerStartDates.has(onePeriod.startDate)).reduce((entries, { startDate }) => (
    entries.flatMap((oneEntry) => (isBreakOfCycle(oneEntry) ? endNotHavingPeriodsOnDate([oneEntry], cycle.id, startDate) : [oneEntry]))
  ), keptEntries.concat(addedEntries))
  return { periods, cycleEntries: changedEntries }
}
