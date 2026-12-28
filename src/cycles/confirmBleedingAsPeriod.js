// The user said this bleeding is their period and which day it started. Returns
// { periods, breaks, cycleToAskAbout (see findUnusualCycleToAskAbout),
// missedPeriodsToAskAbout (see addConfirmedPeriod), cycleEntries }. A start
// inside (or right after) a known period means that period went on longer;
// otherwise a new period is added.

import { addConfirmedPeriod } from './addConfirmedPeriod.js'
import { checkWhetherDateSpansTouch } from './checkWhetherDateSpansTouch.js'
import { attachRecordedBreaks } from './attachRecordedBreaks.js'
import { endNotHavingPeriodsOnDate } from './endNotHavingPeriodsOnDate.js'
import { findRecordedBreakOnDate } from './findRecordedBreakOnDate.js'
import { findUnusualCycleToAskAbout } from './findUnusualCycleToAskAbout.js'
import { keepPeriodsApart } from './keepPeriodsApart.js'

export function confirmBleedingAsPeriod(cycle, bleeding, startDate, cycleEntries) {
  const periods = cycle.periods || []
  // The latest one, if several lie close together.
  const continuedPeriod = [...periods].reverse().find((onePeriod) => !onePeriod.isPredicted && onePeriod.startDate <= startDate
    && !findRecordedBreakOnDate(cycle, startDate)
    && checkWhetherDateSpansTouch(onePeriod, { startDate, endDate: startDate }))
  if (continuedPeriod) {
    return {
      periods: keepPeriodsApart(periods.map((onePeriod) => (onePeriod === continuedPeriod
        ? { ...onePeriod, endDate: bleeding.endDate > onePeriod.endDate ? bleeding.endDate : onePeriod.endDate }
        : onePeriod))),
      breaks: cycle.breaks || [],
      cycleEntries,
      cycleToAskAbout: null,
      missedPeriodsToAskAbout: null
    }
  }
  const changedEntries = endNotHavingPeriodsOnDate(cycleEntries, cycle.id, startDate)
  const changedCycle = cycleEntries ? attachRecordedBreaks(cycle, changedEntries) : cycle
  const addedResult = addConfirmedPeriod(changedCycle, { startDate, endDate: bleeding.endDate, startIsSetByUser: true, endIsSetByUser: false })
  return { ...addedResult, cycleEntries: changedEntries, cycleToAskAbout: findUnusualCycleToAskAbout(changedCycle, addedResult, startDate) }
}
