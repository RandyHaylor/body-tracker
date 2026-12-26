// A period start the user entered in setup. Close to a known period (closer than
// any two periods can be), that period's start moves; otherwise a period is
// added. replacedStartDate: a period that goes when one is added, or null.
// Returns { periods, notPeriods, breaks }.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { adjustPeriodsToLoggedFlow } from './adjustPeriodsToLoggedFlow.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { listFlowDatesFromCycleEntries } from './listFlowDatesFromCycleEntries.js'
import { setPeriodDatesByUser } from './setPeriodDatesByUser.js'

export function enterPeriodStartFromSetup(cycle, startDate, replacedStartDate, cycleEntries) {
  const { periods = [], notPeriods = [], breaks = [] } = cycle
  const minimumDaysBetweenStarts =
    loadMenstrualCyclePolicyRuleValuesById('menstrual.period.minimumDaysBetweenStarts').days
  const nearbyPeriod = [...periods].reverse().find(
    (onePeriod) => Math.abs(countCalendarDaysBetweenDateStrings(onePeriod.startDate, startDate)) < minimumDaysBetweenStarts
  )
  if (!nearbyPeriod) return setPeriodDatesByUser(cycle, replacedStartDate, { startDate, endDate: null }, cycleEntries)

  const { isPredicted, ...knownFields } = nearbyPeriod
  const movedPeriod = {
    ...knownFields, startDate, startIsSetByUser: true,
    endDate: nearbyPeriod.endDate > startDate ? nearbyPeriod.endDate : startDate
  }
  return {
    periods: adjustPeriodsToLoggedFlow(
      periods.map((onePeriod) => (onePeriod === nearbyPeriod ? movedPeriod : onePeriod)),
      listFlowDatesFromCycleEntries(cycleEntries, cycle.id),
      (cycle.setupAnswers || {}).usualPeriodLengthDays
    ),
    notPeriods,
    breaks
  }
}
