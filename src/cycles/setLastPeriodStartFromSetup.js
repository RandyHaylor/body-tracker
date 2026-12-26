// The setup answer "First day of your last period" is a period the user
// specified, not a flow symptom and not a separate answer. Returns
// { periods, notPeriods, breaks }.
//   - No date ("Not sure"), or the start already known: nothing changes.
//   - Close to a known period (closer than any two periods can be): that
//     period's start moves.
//   - Otherwise a period is added. If it is earlier than a last period that was
//     only entered, never logged, the user is correcting that one: it goes.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { adjustPeriodsToLoggedFlow } from './adjustPeriodsToLoggedFlow.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { listFlowDatesFromCycleEntries } from './listFlowDatesFromCycleEntries.js'
import { setPeriodDatesByUser } from './setPeriodDatesByUser.js'

export function setLastPeriodStartFromSetup(cycle, startDate, cycleEntries) {
  const periods = cycle.periods || []
  const notPeriods = cycle.notPeriods || []
  const breaks = cycle.breaks || []
  const lastPeriod = periods[periods.length - 1]
  if (!startDate || (lastPeriod && lastPeriod.startDate === startDate)) return { periods, notPeriods, breaks }

  const minimumDaysBetweenStarts =
    loadMenstrualCyclePolicyRuleValuesById('menstrual.period.minimumDaysBetweenStarts').days
  const flowDates = listFlowDatesFromCycleEntries(cycleEntries, cycle.id)
  const nearbyPeriod = [...periods].reverse().find(
    (onePeriod) => Math.abs(countCalendarDaysBetweenDateStrings(onePeriod.startDate, startDate)) < minimumDaysBetweenStarts
  )
  if (nearbyPeriod) {
    const movedPeriod = {
      ...nearbyPeriod, startDate, startIsSetByUser: true,
      endDate: nearbyPeriod.endDate > startDate ? nearbyPeriod.endDate : startDate
    }
    return {
      periods: adjustPeriodsToLoggedFlow(
        periods.map((onePeriod) => (onePeriod === nearbyPeriod ? movedPeriod : onePeriod)),
        flowDates,
        (cycle.setupAnswers || {}).usualPeriodLengthDays
      ),
      notPeriods,
      breaks
    }
  }
  const lastPeriodWasOnlyEntered = lastPeriod && startDate < lastPeriod.startDate
    && !flowDates.some((oneDate) => oneDate >= lastPeriod.startDate && oneDate <= lastPeriod.endDate)
  return setPeriodDatesByUser(cycle, lastPeriodWasOnlyEntered ? lastPeriod.startDate : null, { startDate, endDate: null }, cycleEntries)
}
