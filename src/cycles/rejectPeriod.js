// The user said this was not a period. Its bleeding stays logged, marked as not
// part of a period. Predictions kept only because of it go too, and a break it
// ended goes on; "I did not have a period" was only about the time up to it, so
// that goes. Returns { periods, breaks, cycleEntries }.

import { markFlowAsNotPartOfPeriod } from './markFlowAsNotPartOfPeriod.js'

export function rejectPeriod(cycle, rejectedPeriod, cycleEntries) {
  const periods = (cycle.periods || []).filter((onePeriod) => onePeriod !== rejectedPeriod)
  while (periods.length > 0 && periods[periods.length - 1].isPredicted) periods.pop()
  return {
    periods,
    breaks: (cycle.breaks || []).filter((oneBreak) => !(oneBreak.isMissedPeriod && oneBreak.endDate === rejectedPeriod.startDate)).map(
      (oneBreak) => (oneBreak.endDate === rejectedPeriod.startDate ? { ...oneBreak, endDate: null } : oneBreak)
    ),
    cycleEntries: markFlowAsNotPartOfPeriod(cycleEntries, cycle.id, rejectedPeriod, true)
  }
}
