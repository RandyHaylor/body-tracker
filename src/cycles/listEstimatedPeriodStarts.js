// The estimated period starts on the calendar, passed or still to come:
//   [{ startDate, earliestDate, latestDate }]
// Each has the same margin: how far the next period may be off (see
// predictNextPeriodRange), also a stored one, which has none of its own. The
// margin stays between the known periods around it.
//   cyclePhases: see listCyclePhases

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { predictNextPeriodRange } from './predictNextPeriodRange.js'

function measureMargin(periods, cycle) {
  const nextPeriodRange = predictNextPeriodRange(periods, cycle)
  if (!nextPeriodRange) {
    const { days } = loadMenstrualCyclePolicyRuleValuesById('menstrual.prediction.minimumDaysEitherSide')
    return { daysBefore: days, daysAfter: days }
  }
  const { earliestDate, expectedDate, latestDate } = nextPeriodRange
  return {
    daysBefore: countCalendarDaysBetweenDateStrings(earliestDate, expectedDate),
    daysAfter: countCalendarDaysBetweenDateStrings(expectedDate, latestDate)
  }
}

export function listEstimatedPeriodStarts(cyclePhases, cycle, todayDate) {
  const periods = (cycle.periods || []).filter((onePeriod) => onePeriod.startDate <= todayDate)
  const knownPeriods = periods.filter((onePeriod) => !onePeriod.isPredicted)
  const { daysBefore, daysAfter } = measureMargin(periods, cycle)
  return cyclePhases
    .filter((onePhase) => onePhase.type === 'menstrual' && onePhase.cycleStartIsPredicted)
    .map(({ startDate }) => {
      const periodBefore = knownPeriods.filter((onePeriod) => onePeriod.startDate < startDate).pop()
      const periodAfter = knownPeriods.find((onePeriod) => onePeriod.startDate > startDate)
      const earliestDates = [addCalendarDaysToDateString(startDate, -daysBefore)]
      if (periodBefore) earliestDates.push(addCalendarDaysToDateString(periodBefore.endDate, 1))
      const latestDates = [addCalendarDaysToDateString(startDate, daysAfter)]
      if (periodAfter) latestDates.push(addCalendarDaysToDateString(periodAfter.startDate, -1))
      return { startDate, earliestDate: earliestDates.sort().pop(), latestDate: latestDates.sort()[0] }
    })
}
