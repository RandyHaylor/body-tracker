// The user changed a period's dates or its outlier mark, or added a period
// themselves. A date they changed stays put from then on; one they left as it
// was keeps following the logged flow, as does the end when no last day is
// given. Changing a predicted period makes it a confirmed one. Symptoms keep
// their dates; flow in it is no longer marked as not part of a period. "Not
// having periods" ends where the period starts.
//   changedStartDate: the start of the stored period to change; null adds one,
//                     also on a day inside another period, which then ends before it.
//   isOutlier: the cycle leading up to this period was an uncommon length.
// Returns { periods, breaks, cycleEntries }. What to ask the user after that: see
// fillGapsBesideNewStarts and findCloseStartsToAskAbout.

import { addConfirmedPeriod } from './addConfirmedPeriod.js'
import { adjustPeriodsToLoggedFlow } from './adjustPeriodsToLoggedFlow.js'
import { attachRecordedBreaks } from './attachRecordedBreaks.js'
import { endNotHavingPeriodsOnDate } from './endNotHavingPeriodsOnDate.js'
import { listFlowDatesFromCycleEntries } from './listFlowDatesFromCycleEntries.js'
import { markFlowAsNotPartOfPeriod } from './markFlowAsNotPartOfPeriod.js'

export function setPeriodDatesByUser(cycle, changedStartDate, { startDate, endDate, isOutlier }, cycleEntries) {
  const periods = cycle.periods || []
  const changedPeriod = periods.find((onePeriod) => onePeriod.startDate === changedStartDate && !onePeriod.isPredicted)
  const endIsUnchanged = Boolean(changedPeriod) && changedPeriod.endDate === endDate
  const { isOutlier: unusedFormerMark, enteredEndDate, ...formerFields } = changedPeriod || {}
  const periodSetByUser = {
    // It stays the same record.
    ...formerFields,
    startDate,
    endDate: endDate || startDate,
    startIsSetByUser: changedPeriod && changedPeriod.startDate === startDate ? changedPeriod.startIsSetByUser : true,
    endIsSetByUser: endIsUnchanged ? changedPeriod.endIsSetByUser : Boolean(endDate),
    ...(endIsUnchanged && enteredEndDate ? { enteredEndDate } : {}),
    ...(isOutlier ? { isOutlier: true } : {})
  }
  const changedEntries = endNotHavingPeriodsOnDate(
    markFlowAsNotPartOfPeriod(cycleEntries, cycle.id, periodSetByUser, false), cycle.id, startDate
  )
  const addedResult = addConfirmedPeriod(
    attachRecordedBreaks({
      ...cycle,
      periods: periods.filter((onePeriod) => onePeriod !== changedPeriod && !(onePeriod.isPredicted && onePeriod.startDate === changedStartDate))
    }, changedEntries), periodSetByUser
  )
  return {
    periods: adjustPeriodsToLoggedFlow(
      addedResult.periods,
      listFlowDatesFromCycleEntries(changedEntries, cycle.id),
      (cycle.setupAnswers || {}).usualPeriodLengthDays
    ),
    breaks: addedResult.breaks,
    cycleEntries: changedEntries
  }
}
