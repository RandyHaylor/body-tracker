// A period start the user entered in setup. Close to a known period (closer than
// any two periods can be), that period's start moves; otherwise a period is
// added. replacedStartDate: a period that goes when one is added, or null.
// Nothing is estimated between entered periods: several old dates are entered at
// once, in any order. Returns { periods, breaks, cycleEntries }.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { adjustPeriodsToLoggedFlow } from './adjustPeriodsToLoggedFlow.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { listFlowDatesFromCycleEntries } from './listFlowDatesFromCycleEntries.js'
import { setPeriodDatesByUser } from './setPeriodDatesByUser.js'

export function enterPeriodStartFromSetup(cycle, startDate, replacedStartDate, cycleEntries) {
  const { periods = [], breaks = [] } = cycle
  const minimumDaysBetweenStarts =
    loadMenstrualCyclePolicyRuleValuesById('menstrual.period.minimumDaysBetweenStarts').days
  const nearbyPeriod = [...periods].reverse().find(
    (onePeriod) => Math.abs(countCalendarDaysBetweenDateStrings(onePeriod.startDate, startDate)) < minimumDaysBetweenStarts
  )
  if (!nearbyPeriod) {
    const { missedPeriodsToAskAbout, ...enteredFields } = setPeriodDatesByUser(cycle, replacedStartDate, { startDate, endDate: null }, cycleEntries)
    const newEstimates = missedPeriodsToAskAbout ? missedPeriodsToAskAbout.estimates : []
    return {
      ...enteredFields,
      periods: enteredFields.periods.filter((onePeriod) => !newEstimates.some((oneEstimate) => onePeriod.isPredicted && oneEstimate.startDate === onePeriod.startDate))
    }
  }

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
    breaks,
    cycleEntries
  }
}
