// The lengths shown under Reports, Stats. Each is
// { averageDays (one decimal), shortestDays, longestDays, count } or null when
// nothing is known: { cycleLength, periodLength, follicularLength }.
//   - Cycles: those that count in the average (see listFinishedCycles).
//   - Periods: confirmed ones whose last day is known. One close enough to
//     today to go on is not over yet. Those too close together are ignored.
//   - Follicular: an estimate, since luteal is counted back a fixed number of
//     days. That is also why there is no luteal average: it would only repeat
//     that number.

import { checkWhetherPeriodLengthIsKnown } from './checkWhetherPeriodLengthIsKnown.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { listCloseStartGroups } from './listCloseStartGroups.js'
import { listFinishedCycles } from './listFinishedCycles.js'

function summarizeLengths(lengthsInDays) {
  if (lengthsInDays.length === 0) return null
  const averageDays = lengthsInDays.reduce((lengthSum, oneLength) => lengthSum + oneLength, 0) / lengthsInDays.length
  return {
    averageDays: Math.round(averageDays * 10) / 10,
    shortestDays: Math.min(...lengthsInDays),
    longestDays: Math.max(...lengthsInDays),
    count: lengthsInDays.length
  }
}

const countDays = (startDate, endDate) => countCalendarDaysBetweenDateStrings(startDate, endDate) + 1

export function summarizeCycleLengths(cycle, cyclePhases, todayDate) {
  const periods = cycle.periods || []
  const countedCycles = listFinishedCycles(periods, cycle).filter((oneCycle) => oneCycle.countsInAverage)
  const closePeriods = new Set(listCloseStartGroups(periods, cycle).flat())
  const countedStartDates = new Set(countedCycles.map((oneCycle) => oneCycle.startDate))
  return {
    cycleLength: summarizeLengths(countedCycles.map((oneCycle) => oneCycle.lengthDays)),
    periodLength: summarizeLengths(
      periods
        .filter((onePeriod) => !onePeriod.isPredicted && !closePeriods.has(onePeriod) && checkWhetherPeriodLengthIsKnown(onePeriod, todayDate))
        .map((onePeriod) => countDays(onePeriod.startDate, onePeriod.endDate))
    ),
    follicularLength: summarizeLengths(
      cyclePhases
        .filter((onePhase) => onePhase.type === 'follicular' && countedStartDates.has(onePhase.cycleStartDate))
        .map((onePhase) => countDays(onePhase.startDate, onePhase.endDate))
    )
  }
}
