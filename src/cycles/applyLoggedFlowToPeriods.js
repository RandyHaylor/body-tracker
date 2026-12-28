// What a change to the logged symptoms means for the cycle's periods. A period
// is its own record; flow is a symptom and only evidence for one (user,
// 2026-12-24).
//   savedEntry:      the reading just added or edited; null after a deletion.
//   markWasTakenOff: the user just took "Not part of a period" off it.
// Returns { periods, breaks, cycleEntries, bleedingToAskAbout, cycleToAskAbout,
// missedPeriodsToAskAbout (see addConfirmedPeriod) }:
//   - Flow within the normal length of a period belongs to it, and so does flow that
//     goes on after that. A last day the user set does not move for it.
//   - New flow that fits the cycle (see checkWhetherPeriodStartFits) adds a period
//     without asking. If the cycle before it was unusual, cycleToAskAbout says
//     so (see findUnusualCycleToAskAbout).
//   - Any other new flow stays data, and bleedingToAskAbout ({ startDate,
//     endDate }) says what to ask the user about. Flow beside bleeding the user
//     said is not part of a period gets the same mark and is not asked about.

import { addConfirmedPeriod } from './addConfirmedPeriod.js'
import { adjustPeriodsToLoggedFlow } from './adjustPeriodsToLoggedFlow.js'
import { attachRecordedBreaks } from './attachRecordedBreaks.js'
import { checkWhetherDateSpansTouch } from './checkWhetherDateSpansTouch.js'
import { checkWhetherPeriodStartFits } from './checkWhetherPeriodStartFits.js'
import { findLastDayFlowBelongsToPeriod } from './findLastDayFlowBelongsToPeriod.js'
import { findUnusualCycleToAskAbout } from './findUnusualCycleToAskAbout.js'
import { groupDatesIntoBleedings } from './groupDatesIntoBleedings.js'
import { listFlowDatesFromCycleEntries } from './listFlowDatesFromCycleEntries.js'
import { listNotPeriodSpans } from './listNotPeriodSpans.js'
import { markFlowAsNotPartOfPeriod } from './markFlowAsNotPartOfPeriod.js'

export function applyLoggedFlowToPeriods(cycle, cycleEntries, savedEntry, { markWasTakenOff = false } = {}) {
  const flowDates = listFlowDatesFromCycleEntries(cycleEntries, cycle.id)
  const { usualPeriodLengthDays } = cycle.setupAnswers || {}
  const adjustedCycle = {
    ...attachRecordedBreaks(cycle, cycleEntries),
    periods: adjustPeriodsToLoggedFlow(cycle.periods, flowDates, usualPeriodLengthDays),
    breaks: cycle.breaks || []
  }
  const { periods, breaks } = adjustedCycle
  const nothingToAsk = { periods, breaks, cycleEntries, bleedingToAskAbout: null, cycleToAskAbout: null, missedPeriodsToAskAbout: null }
  const savedFlowDates = listFlowDatesFromCycleEntries([savedEntry], cycle.id)
  if (savedFlowDates.length === 0) return nothingToAsk

  const bleeding = groupDatesIntoBleedings(flowDates)
    .find((oneBleeding) => savedFlowDates[0] >= oneBleeding.startDate && savedFlowDates[0] <= oneBleeding.endDate)
  const touchesBleeding = (oneSpan) => checkWhetherDateSpansTouch(oneSpan, bleeding)
  const isWithinLengthOf = ({ startDate, isPredicted }) => !isPredicted && bleeding.startDate >= startDate
    && bleeding.startDate <= findLastDayFlowBelongsToPeriod(startDate, usualPeriodLengthDays)
  if (periods.some((onePeriod) => touchesBleeding(onePeriod) || isWithinLengthOf(onePeriod))) return nothingToAsk
  if (!markWasTakenOff && listNotPeriodSpans(cycleEntries, cycle.id).some(touchesBleeding)) {
    return { ...nothingToAsk, cycleEntries: markFlowAsNotPartOfPeriod(cycleEntries, cycle.id, bleeding, true) }
  }
  if (!checkWhetherPeriodStartFits(bleeding.startDate, adjustedCycle)) return { ...nothingToAsk, bleedingToAskAbout: bleeding }

  const addedResult = addConfirmedPeriod(adjustedCycle, { ...bleeding, startIsSetByUser: false, endIsSetByUser: false })
  return {
    ...addedResult,
    cycleEntries,
    bleedingToAskAbout: null,
    cycleToAskAbout: findUnusualCycleToAskAbout(adjustedCycle, addedResult, bleeding.startDate)
  }
}
