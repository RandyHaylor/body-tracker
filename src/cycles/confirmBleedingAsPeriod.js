// The user said this bleeding is their period and which day it started. Returns
// { periods, breaks, cycleToAskAbout (see findUnusualCycleToAskAbout),
// missedPeriodsToAskAbout (see addConfirmedPeriod) }. A start
// inside (or right after) a known period means that period went on longer;
// otherwise a new period is added.

import { addConfirmedPeriod } from './addConfirmedPeriod.js'
import { checkWhetherDateSpansTouch } from './checkWhetherDateSpansTouch.js'
import { findOpenBreak } from './findOpenBreak.js'
import { findUnusualCycleToAskAbout } from './findUnusualCycleToAskAbout.js'
import { keepPeriodsApart } from './keepPeriodsApart.js'

export function confirmBleedingAsPeriod(cycle, bleeding, startDate) {
  const periods = cycle.periods || []
  const openBreak = findOpenBreak(cycle)
  // The latest one, if several lie close together.
  const continuedPeriod = [...periods].reverse().find((onePeriod) => !onePeriod.isPredicted && onePeriod.startDate <= startDate
    && !(openBreak && startDate >= openBreak.startDate)
    && checkWhetherDateSpansTouch(onePeriod, { startDate, endDate: startDate }))
  if (continuedPeriod) {
    return {
      periods: keepPeriodsApart(periods.map((onePeriod) => (onePeriod === continuedPeriod
        ? { ...onePeriod, endDate: bleeding.endDate > onePeriod.endDate ? bleeding.endDate : onePeriod.endDate }
        : onePeriod))),
      breaks: cycle.breaks || [],
      cycleToAskAbout: null,
      missedPeriodsToAskAbout: null
    }
  }
  const addedResult = addConfirmedPeriod(cycle, { startDate, endDate: bleeding.endDate, startIsSetByUser: true, endIsSetByUser: false })
  return { ...addedResult, cycleToAskAbout: findUnusualCycleToAskAbout(cycle, addedResult, startDate) }
}
