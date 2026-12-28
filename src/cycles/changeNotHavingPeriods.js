// What adding, changing or deleting a "Not having periods" entry means for the
// stored estimates between two known periods: none inside it, and they come back
// when it no longer covers them. Estimates after the last known period are worked
// out every time anyway.
//   cycleEntries, changedEntries: all entries, before and after
// Returns { periods, cycleEntries }.

import { attachRecordedBreaks } from './attachRecordedBreaks.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { estimatePeriodsInGap } from './estimatePeriodsInGap.js'
import { findRecordedBreakOnDate } from './findRecordedBreakOnDate.js'
import { keepPeriodsApart } from './keepPeriodsApart.js'
import { readAcceptedCycleLengths } from './readAcceptedCycleLengths.js'

export function changeNotHavingPeriods(cycle, cycleEntries, changedEntries) {
  const changedCycle = attachRecordedBreaks(cycle, changedEntries)
  const involvedBreaks = attachRecordedBreaks(cycle, cycleEntries).recordedBreaks.concat(changedCycle.recordedBreaks)
  const { maximumDays } = readAcceptedCycleLengths(cycle)
  const periods = cycle.periods || []
  const knownPeriods = periods.filter((onePeriod) => !onePeriod.isPredicted)

  const estimates = knownPeriods.slice(1).flatMap((laterPeriod, periodIndex) => {
    const earlierPeriod = knownPeriods[periodIndex]
    const isInGap = (calendarDate) => calendarDate > earlierPeriod.startDate && calendarDate < laterPeriod.startDate
    const storedEstimates = periods.filter((onePeriod) => onePeriod.isPredicted && isInGap(onePeriod.startDate))
    const touchesGap = ({ startDate, endDate }) => startDate < laterPeriod.startDate && (endDate === null || endDate > earlierPeriod.startDate)
    if (!involvedBreaks.some(touchesGap)) return storedEstimates
    const gapDays = countCalendarDaysBetweenDateStrings(earlierPeriod.startDate, laterPeriod.startDate)
    if (gapDays <= maximumDays || (cycle.breaks || []).some((oneBreak) => isInGap(oneBreak.startDate))) {
      return storedEstimates.filter((onePeriod) => !findRecordedBreakOnDate(changedCycle, onePeriod.startDate))
    }
    return estimatePeriodsInGap(knownPeriods.slice(0, periodIndex + 1), laterPeriod.startDate, changedCycle)
  })
  return { periods: keepPeriodsApart(knownPeriods.concat(estimates)), cycleEntries: changedEntries }
}
