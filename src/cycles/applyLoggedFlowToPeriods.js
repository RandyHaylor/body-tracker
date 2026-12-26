// What a change to the logged symptoms means for the cycle's periods. A period
// is its own record; flow is a symptom and only evidence for one (user,
// 2026-12-24).
//   savedEntry: the reading just added or edited; null after a deletion.
// Returns { periods, breaks, bleedingToAskAbout, cycleToAskAbout }:
//   - Flow that goes on belongs to the period it touches.
//   - New flow that fits the cycle (see matchPeriodStartToCycle) adds a period
//     without asking. If the cycle before it was unusual, cycleToAskAbout says
//     so (see findUnusualCycleToAskAbout).
//   - Any other new flow stays data, and bleedingToAskAbout ({ startDate,
//     endDate }) says what to ask the user about. Flow beside bleeding the user
//     said is not a period is never asked about again.

import { addConfirmedPeriod } from './addConfirmedPeriod.js'
import { adjustPeriodsToLoggedFlow } from './adjustPeriodsToLoggedFlow.js'
import { checkWhetherDateSpansTouch } from './checkWhetherDateSpansTouch.js'
import { findUnusualCycleToAskAbout } from './findUnusualCycleToAskAbout.js'
import { listFlowDatesFromCycleEntries } from './listFlowDatesFromCycleEntries.js'
import { matchPeriodStartToCycle } from './matchPeriodStartToCycle.js'

function findBleedingAroundDate(flowDates, calendarDate) {
  const bleedings = []
  for (const oneDate of flowDates) {
    const lastBleeding = bleedings[bleedings.length - 1]
    const oneDaySpan = { startDate: oneDate, endDate: oneDate }
    if (lastBleeding && checkWhetherDateSpansTouch(lastBleeding, oneDaySpan)) lastBleeding.endDate = oneDate
    else bleedings.push(oneDaySpan)
  }
  return bleedings.find((oneBleeding) => calendarDate >= oneBleeding.startDate && calendarDate <= oneBleeding.endDate)
}

export function applyLoggedFlowToPeriods(cycle, cycleEntries, savedEntry) {
  const flowDates = listFlowDatesFromCycleEntries(cycleEntries, cycle.id)
  const adjustedCycle = {
    ...cycle,
    periods: adjustPeriodsToLoggedFlow(cycle.periods, flowDates, (cycle.setupAnswers || {}).usualPeriodLengthDays),
    breaks: cycle.breaks || []
  }
  const { periods, breaks } = adjustedCycle
  const nothingToAsk = { periods, breaks, bleedingToAskAbout: null, cycleToAskAbout: null }
  const savedFlowDates = listFlowDatesFromCycleEntries([savedEntry], cycle.id)
  if (savedFlowDates.length === 0) return nothingToAsk

  const bleeding = findBleedingAroundDate(flowDates, savedFlowDates[0])
  const isAlreadySettled = periods.concat(cycle.notPeriods || []).some((oneSpan) => checkWhetherDateSpansTouch(oneSpan, bleeding))
  if (isAlreadySettled) return nothingToAsk
  if (!matchPeriodStartToCycle(bleeding.startDate, adjustedCycle).fits) return { ...nothingToAsk, bleedingToAskAbout: bleeding }

  const addedResult = addConfirmedPeriod(adjustedCycle, { ...bleeding, startIsSetByUser: false, endIsSetByUser: false })
  return {
    ...addedResult,
    bleedingToAskAbout: null,
    cycleToAskAbout: findUnusualCycleToAskAbout(adjustedCycle, addedResult, bleeding.startDate)
  }
}
