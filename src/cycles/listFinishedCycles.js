// Every finished cycle (one period start to the next), oldest first:
//   { startDate, endDate (day before the next period), lengthDays,
//     nextStartDate,
//     isLeftOut: the user marked the period after it as an outlier,
//     hasPrediction: a period at either end was only predicted,
//     isInterrupted: not one cycle but a break: outside the accepted lengths,
//                    or the user was not having periods during it,
//     isBreak: no cycle is reported for it: longer than a cycle can be, or a
//              time without periods in it,
//     touchesCloseStart: it begins or ends at a start date too close to another
//                        one (see listCloseStartGroups); such dates are ignored,
//     countsInAverage }
//   periods: the cycle's stored periods, oldest first.

import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { listCloseStartGroups } from './listCloseStartGroups.js'
import { readAcceptedCycleLengths } from './readAcceptedCycleLengths.js'

export function listFinishedCycles(periods, cycle) {
  const { minimumDays, maximumDays } = readAcceptedCycleLengths(cycle)
  const closePeriods = new Set(listCloseStartGroups(periods, cycle).flat())
  return periods.slice(1).map((nextPeriod, periodIndex) => {
    const period = periods[periodIndex]
    const lengthDays = countCalendarDaysBetweenDateStrings(period.startDate, nextPeriod.startDate)
    const hasPrediction = Boolean(period.isPredicted || nextPeriod.isPredicted)
    const containsBreak = (cycle.breaks || []).concat(cycle.recordedBreaks || []).some(
      (oneBreak) => oneBreak.startDate < nextPeriod.startDate && (oneBreak.endDate === null || oneBreak.endDate > period.startDate)
    )
    const isBreak = containsBreak || (!hasPrediction && lengthDays > maximumDays)
    const isInterrupted = isBreak || (!hasPrediction && lengthDays < minimumDays)
    const isLeftOut = Boolean(nextPeriod.isOutlier)
    const touchesCloseStart = closePeriods.has(period) || closePeriods.has(nextPeriod)
    return {
      startDate: period.startDate,
      endDate: addCalendarDaysToDateString(nextPeriod.startDate, -1),
      nextStartDate: nextPeriod.startDate,
      lengthDays, isLeftOut, hasPrediction, isInterrupted, isBreak, touchesCloseStart,
      countsInAverage: !isLeftOut && !hasPrediction && !isInterrupted && !touchesCloseStart
    }
  })
}
