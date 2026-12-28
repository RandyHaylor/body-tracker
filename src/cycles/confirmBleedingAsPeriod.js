// The user said this bleeding is their period and which day it started. Returns
// { periods, breaks, cycleEntries }. A start inside (or right after) a known period
// means that period went on longer, which is noted as the user's answer
// (isConfirmedByUser); otherwise a new period is added. What to ask
// the user after that: see fillGapsBesideNewStarts and findCloseStartsToAskAbout.

import { addConfirmedPeriod } from './addConfirmedPeriod.js'
import { checkWhetherDateSpansTouch } from './checkWhetherDateSpansTouch.js'
import { attachRecordedBreaks } from './attachRecordedBreaks.js'
import { endNotHavingPeriodsOnDate } from './endNotHavingPeriodsOnDate.js'
import { findRecordedBreakOnDate } from './findRecordedBreakOnDate.js'
import { keepPeriodsApart } from './keepPeriodsApart.js'

export function confirmBleedingAsPeriod(cycle, bleeding, startDate, cycleEntries) {
  const periods = cycle.periods || []
  // The latest one, if several lie close together.
  const continuedPeriod = [...periods].reverse().find((onePeriod) => !onePeriod.isPredicted && onePeriod.startDate <= startDate
    && !findRecordedBreakOnDate(cycle, startDate)
    && checkWhetherDateSpansTouch(onePeriod, { startDate, endDate: startDate }))
  if (continuedPeriod) {
    const { enteredEndDate, ...otherFields } = continuedPeriod
    const formerEndDate = enteredEndDate || continuedPeriod.endDate
    const longerPeriod = { ...otherFields, endDate: bleeding.endDate > formerEndDate ? bleeding.endDate : formerEndDate, isConfirmedByUser: true }
    return {
      periods: keepPeriodsApart(periods.map((onePeriod) => (onePeriod === continuedPeriod ? longerPeriod : onePeriod))),
      breaks: cycle.breaks || [],
      cycleEntries
    }
  }
  const changedEntries = endNotHavingPeriodsOnDate(cycleEntries, cycle.id, startDate)
  const changedCycle = cycleEntries ? attachRecordedBreaks(cycle, changedEntries) : cycle
  const { periods: changedPeriods, breaks } = addConfirmedPeriod(changedCycle, { startDate, endDate: bleeding.endDate, startIsSetByUser: true, endIsSetByUser: false })
  return { periods: changedPeriods, breaks, cycleEntries: changedEntries }
}
