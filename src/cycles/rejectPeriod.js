// The user said this was not a period. Its bleeding stays logged, marked as not
// part of a period. Predictions kept only because of it go too. "Not having
// periods" that it ended goes on, unless a period follows; "I did not have a
// period" was only about the time up to it, so that goes. Returns { periods, breaks, cycleEntries }.

import notHavingPeriods from '../policy/notHavingPeriods.json' with { type: 'json' }
import { markFlowAsNotPartOfPeriod } from './markFlowAsNotPartOfPeriod.js'
import { readStartOfDayAsIsoTimestamp } from './readStartOfDayAsIsoTimestamp.js'

export function rejectPeriod(cycle, rejectedPeriod, cycleEntries) {
  const periods = (cycle.periods || []).filter((onePeriod) => onePeriod !== rejectedPeriod)
  while (periods.length > 0 && periods[periods.length - 1].isPredicted) periods.pop()
  const isLastPeriod = !periods.some((onePeriod) => onePeriod.startDate > rejectedPeriod.startDate)
  const checkWhetherWasEnded = (oneEntry) => isLastPeriod && oneEntry.item === notHavingPeriods.item && oneEntry.cycleId === cycle.id
    && oneEntry.until === readStartOfDayAsIsoTimestamp(rejectedPeriod.startDate)
  return {
    periods,
    breaks: (cycle.breaks || []).filter((oneBreak) => oneBreak.endDate !== rejectedPeriod.startDate),
    cycleEntries: markFlowAsNotPartOfPeriod(cycleEntries, cycle.id, rejectedPeriod, true).map((oneEntry) => {
      if (!checkWhetherWasEnded(oneEntry)) return oneEntry
      const { enteredUntil = null, ...otherFields } = oneEntry
      return { ...otherFields, until: enteredUntil }
    })
  }
}
