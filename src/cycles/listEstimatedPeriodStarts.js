// The estimated period starts on the calendar, passed or still to come:
//   [{ startDate, earliestDate, latestDate }]
// Each has the same margin: how far the next period may be off (see
// predictNextPeriodRange). It never reaches into the last known period.
//   cyclePhases: see listCyclePhases

import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { predictNextPeriodRange } from './predictNextPeriodRange.js'

export function listEstimatedPeriodStarts(cyclePhases, cycle, todayDate) {
  const knownPeriods = (cycle.periods || []).filter((onePeriod) => onePeriod.startDate <= todayDate)
  const nextPeriodRange = predictNextPeriodRange(knownPeriods, cycle)
  if (!nextPeriodRange) return []
  const { earliestDate, expectedDate, latestDate } = nextPeriodRange
  const daysBefore = countCalendarDaysBetweenDateStrings(earliestDate, expectedDate)
  const daysAfter = countCalendarDaysBetweenDateStrings(expectedDate, latestDate)
  const dateAfterLastPeriod = addCalendarDaysToDateString(knownPeriods.at(-1).endDate, 1)
  return cyclePhases
    .filter((onePhase) => onePhase.type === 'menstrual' && onePhase.cycleStartIsPredicted)
    .map(({ startDate }) => ({
      startDate,
      earliestDate: [addCalendarDaysToDateString(startDate, -daysBefore), dateAfterLastPeriod].sort().pop(),
      latestDate: addCalendarDaysToDateString(startDate, daysAfter)
    }))
}
