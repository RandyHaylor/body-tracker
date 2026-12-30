// After two versions of a cycle were merged by ID: period days and spotting days that
// both devices marked are there once, and a day is never both.
//   - Periods that overlap or touch are one, with the smaller ID.
//   - Of two entries for one spotting day, the one with the smaller ID stays; none stays
//     on a period day.
//   cycle: with the periods of both sides, in any order
// Returns { periods, cycleEntries }, always the same for the same content.

import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { convertIsoTimestampToLocalCalendarDateString } from './convertIsoTimestampToLocalCalendarDateString.js'

const describeOrder = ({ startDate, id }) => startDate + ' ' + id

function joinTwoPeriods(earlierPeriod, laterPeriod) {
  const [firstPeriod, secondPeriod] = earlierPeriod.id < laterPeriod.id ? [earlierPeriod, laterPeriod] : [laterPeriod, earlierPeriod]
  const longerPeriod = laterPeriod.endDate > earlierPeriod.endDate ? laterPeriod : earlierPeriod
  return {
    ...secondPeriod, ...firstPeriod,
    startDate: earlierPeriod.startDate, endDate: longerPeriod.endDate, startIsSetByUser: earlierPeriod.startIsSetByUser, endIsSetByUser: longerPeriod.endIsSetByUser
  }
}

export function joinPeriodsAfterMerge(cycle, cycleEntries) {
  const periods = []
  for (const onePeriod of [...(cycle.periods || [])].sort((leftPeriod, rightPeriod) => (describeOrder(leftPeriod) < describeOrder(rightPeriod) ? -1 : 1))) {
    const lastPeriod = periods.at(-1)
    if (lastPeriod && onePeriod.startDate <= addCalendarDaysToDateString(lastPeriod.endDate, 1)) periods[periods.length - 1] = joinTwoPeriods(lastPeriod, onePeriod)
    else periods.push(onePeriod)
  }

  const isSpottingOfCycle = (oneEntry) => oneEntry.cycleId === cycle.id && oneEntry.item === 'spotting'
  const readDate = (oneEntry) => convertIsoTimestampToLocalCalendarDateString(oneEntry.when)
  const smallestIds = new Map()
  for (const oneEntry of cycleEntries.filter(isSpottingOfCycle)) {
    const knownId = smallestIds.get(readDate(oneEntry))
    if (!knownId || oneEntry.id < knownId) smallestIds.set(readDate(oneEntry), oneEntry.id)
  }
  const isPeriodDay = (calendarDate) => periods.some(({ startDate, endDate }) => startDate <= calendarDate && calendarDate <= endDate)
  return {
    periods,
    cycleEntries: cycleEntries.filter((oneEntry) => !isSpottingOfCycle(oneEntry)
      || (smallestIds.get(readDate(oneEntry)) === oneEntry.id && !isPeriodDay(readDate(oneEntry))))
  }
}
