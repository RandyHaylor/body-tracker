// The bleeding the user said is not part of a period, [{ startDate, endDate }],
// oldest first. It is noted on the flow entries themselves (isNotPartOfPeriod).

import { groupDatesIntoBleedings } from './groupDatesIntoBleedings.js'
import { listFlowDatesFromCycleEntries } from './listFlowDatesFromCycleEntries.js'

export function listNotPeriodSpans(cycleEntries, cycleIdentifier) {
  return groupDatesIntoBleedings(listFlowDatesFromCycleEntries(cycleEntries, cycleIdentifier, { areNotPartOfPeriod: true }))
}
