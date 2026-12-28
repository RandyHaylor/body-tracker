// A cycle's status today, for the home widget: day number, phase and the next
// predicted period: its range, and the days until the day itself. The phase comes from listCyclePhases, the same source as
// the Cycle tab. When a predicted day passes with nothing logged, the day is
// counted from that prediction and marked estimated (user, 2026-12-24).

import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { findOpenBreak } from './findOpenBreak.js'
import { listCyclePhases } from './listCyclePhases.js'
import { predictPeriodsAhead } from './predictPeriodsAhead.js'

export function estimateMenstrualCycleStatusForDate(cycleEntries, cycle, todayDate) {
  const openBreak = findOpenBreak(cycle)
  const cycleStatus = {
    isNotHavingPeriods: Boolean(openBreak && todayDate >= openBreak.startDate),
    dayOfCycle: null,
    dayIsEstimated: false,
    phaseType: null,
    phaseIsEstimated: false,
    nextPeriodEarliestDate: null,
    nextPeriodLatestDate: null,
    daysUntilNextPeriod: null
  }
  const currentPhase = listCyclePhases(cycleEntries, cycle, todayDate).find((onePhase) => onePhase.state === 'current')
  if (!currentPhase || !currentPhase.cycleStartDate || currentPhase.isBreak) return cycleStatus

  cycleStatus.dayOfCycle = countCalendarDaysBetweenDateStrings(currentPhase.cycleStartDate, todayDate) + 1
  cycleStatus.dayIsEstimated = currentPhase.cycleStartIsPredicted
  if (currentPhase.type !== 'unknown') {
    cycleStatus.phaseType = currentPhase.type
    cycleStatus.phaseIsEstimated = currentPhase.type !== 'menstrual' || !currentPhase.lastFlowDate || todayDate > currentPhase.lastFlowDate
  }

  if (cycle.predictionsAreShown === false) return cycleStatus

  const knownPeriods = (cycle.periods || []).filter((onePeriod) => onePeriod.startDate <= todayDate)
  const nextPeriod = predictPeriodsAhead(knownPeriods, cycle).find((onePeriod) => onePeriod.startDate > todayDate)
  if (nextPeriod) {
    cycleStatus.nextPeriodEarliestDate = nextPeriod.earliestDate
    cycleStatus.nextPeriodLatestDate = nextPeriod.latestDate
    cycleStatus.daysUntilNextPeriod = countCalendarDaysBetweenDateStrings(todayDate, nextPeriod.startDate)
  }
  return cycleStatus
}
