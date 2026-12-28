// What the user said about start dates close together: which to keep. The answer is
// remembered, so the same dates are not asked about again. A removed period goes.
// Its bleeding stays logged: what goes on from a kept period belongs to that one,
// the rest is marked as not part of a period, or the app would find it again.
//   answers: [{ startDate, isKept }], for the group findCloseStartsToAskAbout gives.
//            If that is another one by now, nothing changes.
// Returns { periods, breaks, cycleEntries, closeStartDatesKept }.

import { adjustPeriodsToLoggedFlow } from './adjustPeriodsToLoggedFlow.js'
import { checkWhetherDateSpansTouch } from './checkWhetherDateSpansTouch.js'
import { findCloseStartsToAskAbout } from './findCloseStartsToAskAbout.js'
import { listFlowDatesFromCycleEntries } from './listFlowDatesFromCycleEntries.js'
import { rejectPeriod } from './rejectPeriod.js'

export function answerCloseStarts(cycle, answers, cycleEntries) {
  const closeStartDatesKept = cycle.closeStartDatesKept || []
  const unchangedFields = { periods: cycle.periods || [], breaks: cycle.breaks || [], cycleEntries: cycleEntries || [], closeStartDatesKept }
  const askedAbout = findCloseStartsToAskAbout(cycle)
  const joinStartDates = (withStartDates) => withStartDates.map((oneItem) => oneItem.startDate).join(',')
  if (!askedAbout || joinStartDates(askedAbout.periods) !== joinStartDates(answers)) return unchangedFields

  const keptPeriods = askedAbout.periods.filter((unusedPeriod, periodIndex) => answers[periodIndex].isKept)
  const removedPeriods = askedAbout.periods.filter((onePeriod) => !keptPeriods.includes(onePeriod))
  const keptAnswers = keptPeriods.length > 1 ? [...new Set(closeStartDatesKept.concat([joinStartDates(keptPeriods)]))] : closeStartDatesKept
  if (removedPeriods.length === 0) return { ...unchangedFields, closeStartDatesKept: keptAnswers }

  const { periods, breaks, cycleEntries: markedEntries } = removedPeriods.reduce(
    (changedFields, onePeriod) => rejectPeriod({ ...cycle, ...changedFields }, onePeriod, changedFields.cycleEntries), unchangedFields
  )
  const remainingPeriods = adjustPeriodsToLoggedFlow(
    periods, listFlowDatesFromCycleEntries(cycleEntries, cycle.id), (cycle.setupAnswers || {}).usualPeriodLengthDays
  )
  const checkWhetherGoesOn = (oneEntry) => listFlowDatesFromCycleEntries([oneEntry], cycle.id).some((oneDate) => (
    remainingPeriods.some((onePeriod) => !onePeriod.isPredicted && checkWhetherDateSpansTouch(onePeriod, { startDate: oneDate, endDate: oneDate }))
  ))
  return {
    periods: remainingPeriods,
    breaks,
    cycleEntries: markedEntries.map((oneEntry, entryIndex) => {
      const { isNotPartOfPeriod: formerMark } = unchangedFields.cycleEntries[entryIndex]
      const wasMarkedJustNow = oneEntry.isNotPartOfPeriod && !formerMark
      if (!wasMarkedJustNow || !checkWhetherGoesOn(unchangedFields.cycleEntries[entryIndex])) return oneEntry
      const { isNotPartOfPeriod, ...otherFields } = oneEntry
      return otherFields
    }),
    closeStartDatesKept: keptAnswers
  }
}
