// Notes on the flow entries of some days that they are not part of a period, or
// takes that note off again. Returns the new entries; all others stay as they are.
//   span: { startDate, endDate }

import { listFlowDatesFromCycleEntries } from './listFlowDatesFromCycleEntries.js'

export function markFlowAsNotPartOfPeriod(cycleEntries, cycleIdentifier, { startDate, endDate }, isNotPartOfPeriod) {
  return (cycleEntries || []).map((oneEntry) => {
    const { isNotPartOfPeriod: isMarked, ...otherFields } = oneEntry || {}
    const isInSpan = listFlowDatesFromCycleEntries([oneEntry], cycleIdentifier, { areNotPartOfPeriod: Boolean(isMarked) })
      .some((oneDate) => oneDate >= startDate && oneDate <= endDate)
    if (!isInSpan || Boolean(isMarked) === isNotPartOfPeriod) return oneEntry
    return isNotPartOfPeriod ? { ...oneEntry, isNotPartOfPeriod } : otherFields
  })
}
