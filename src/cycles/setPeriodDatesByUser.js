// The user changed a period's dates or its outlier mark, or added a period
// themselves. A date they changed stays put from then on; one they left as it
// was keeps following the logged flow, as does the end when no last day is
// given. Changing a predicted period makes it a confirmed one. Symptoms are
// never changed.
//   changedStartDate: the start of the stored period to change; null adds one.
//   isOutlier: the cycle leading up to this period was an uncommon length.
// Returns { periods, notPeriods, breaks }.

import { addConfirmedPeriod } from './addConfirmedPeriod.js'
import { adjustPeriodsToLoggedFlow } from './adjustPeriodsToLoggedFlow.js'
import { listFlowDatesFromCycleEntries } from './listFlowDatesFromCycleEntries.js'

export function setPeriodDatesByUser(cycle, changedStartDate, { startDate, endDate, isOutlier }, cycleEntries) {
  const periods = cycle.periods || []
  const changedPeriod = periods.find((onePeriod) => onePeriod.startDate === changedStartDate && !onePeriod.isPredicted)
  const periodSetByUser = {
    startDate,
    endDate: endDate || startDate,
    startIsSetByUser: changedPeriod && changedPeriod.startDate === startDate ? changedPeriod.startIsSetByUser : true,
    endIsSetByUser: changedPeriod && changedPeriod.endDate === endDate ? changedPeriod.endIsSetByUser : Boolean(endDate),
    ...(isOutlier ? { isOutlier: true } : {})
  }
  const addedResult = addConfirmedPeriod(
    { ...cycle, periods: periods.filter((onePeriod) => onePeriod.startDate !== changedStartDate) }, periodSetByUser
  )
  return {
    periods: adjustPeriodsToLoggedFlow(
      addedResult.periods,
      listFlowDatesFromCycleEntries(cycleEntries, cycle.id),
      (cycle.setupAnswers || {}).usualPeriodLengthDays
    ),
    notPeriods: (cycle.notPeriods || []).filter(
      (oneSpan) => oneSpan.endDate < periodSetByUser.startDate || oneSpan.startDate > periodSetByUser.endDate
    ),
    breaks: addedResult.breaks
  }
}
