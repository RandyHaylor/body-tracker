// The setup answer "First day of your last period" is a period the user
// specified, not a flow symptom and not a separate answer. Returns
// { periods, notPeriods, breaks }.
//   - No date ("Not sure"), or the start already known: nothing changes.
//   - Otherwise it is entered as a period start. If it is earlier than a last
//     period that was only entered, never logged, the user is correcting that
//     one: it goes.

import { enterPeriodStartFromSetup } from './enterPeriodStartFromSetup.js'
import { listFlowDatesFromCycleEntries } from './listFlowDatesFromCycleEntries.js'

export function setLastPeriodStartFromSetup(cycle, startDate, cycleEntries) {
  const { periods = [], notPeriods = [], breaks = [] } = cycle
  const lastPeriod = periods[periods.length - 1]
  if (!startDate || (lastPeriod && lastPeriod.startDate === startDate)) return { periods, notPeriods, breaks }

  const lastPeriodWasOnlyEntered = lastPeriod && startDate < lastPeriod.startDate
    && !listFlowDatesFromCycleEntries(cycleEntries, cycle.id)
      .some((oneDate) => oneDate >= lastPeriod.startDate && oneDate <= lastPeriod.endDate)
  return enterPeriodStartFromSetup(cycle, startDate, lastPeriodWasOnlyEntered ? lastPeriod.startDate : null, cycleEntries)
}
