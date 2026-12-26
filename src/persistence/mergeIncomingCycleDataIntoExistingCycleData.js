// Pure function: merges the cycle parts of UserData (userCycles, cycleEntries).
//   - A cycle matches by id, or by preset (only one Menstrual Cycle exists per
//     user). Existing wins; from the incoming copy only periods are taken.
//   - Incoming periods, and bleeding marked as not a period, are added unless
//     the existing cycle already says something about those days.
//   - Incoming readings are re-pointed at the matched existing cycle, since
//     each device generated its own cycle id.
//   - Readings dedupe by id, so merging the same backup twice adds nothing.
//   - Missing or malformed lists count as empty.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { adjustPeriodsToLoggedFlow } from '../cycles/adjustPeriodsToLoggedFlow.js'
import { checkWhetherDateSpansTouch } from '../cycles/checkWhetherDateSpansTouch.js'
import { countCalendarDaysBetweenDateStrings } from '../cycles/countCalendarDaysBetweenDateStrings.js'
import { listFlowDatesFromCycleEntries } from '../cycles/listFlowDatesFromCycleEntries.js'

function mergePeriodsOfCycle(existingCycle, incomingCycle, mergedCycleEntries) {
  const incomingPeriods = incomingCycle.periods || []
  const incomingNotPeriods = incomingCycle.notPeriods || []
  const incomingRemovedPredictions = incomingCycle.removedPredictions || []
  const incomingBreaks = incomingCycle.breaks || []
  if (incomingBreaks.length + incomingPeriods.length + incomingNotPeriods.length + incomingRemovedPredictions.length === 0) return existingCycle
  const existingPeriods = existingCycle.periods || []
  const existingNotPeriods = existingCycle.notPeriods || []
  const existingSpans = existingPeriods.concat(existingNotPeriods)
  const minimumDaysBetweenStarts =
    loadMenstrualCyclePolicyRuleValuesById('menstrual.period.minimumDaysBetweenStarts').days
  const isNew = (incomingSpan) => !existingSpans.some((oneSpan) => checkWhetherDateSpansTouch(oneSpan, incomingSpan))
  const isFarFromExistingStarts = (incomingPeriod) => existingPeriods.every(
    (onePeriod) => Math.abs(countCalendarDaysBetweenDateStrings(onePeriod.startDate, incomingPeriod.startDate)) >= minimumDaysBetweenStarts
  )
  return {
    ...existingCycle,
    periods: adjustPeriodsToLoggedFlow(
      existingPeriods.concat(incomingPeriods.filter((onePeriod) => isNew(onePeriod) && isFarFromExistingStarts(onePeriod))),
      listFlowDatesFromCycleEntries(mergedCycleEntries, existingCycle.id),
      (existingCycle.setupAnswers || {}).usualPeriodLengthDays
    ),
    breaks: (existingCycle.breaks || []).length > 0 ? existingCycle.breaks : incomingBreaks,
    notPeriods: existingNotPeriods.concat(incomingNotPeriods.filter(isNew)),
    removedPredictions: [...new Set((existingCycle.removedPredictions || []).concat(incomingRemovedPredictions))].sort()
  }
}

export function mergeIncomingCycleDataIntoExistingCycleData(existing, incoming) {
  const mergedCycles = Array.isArray(existing.userCycles) ? [...existing.userCycles] : []
  const mergedCycleEntries = Array.isArray(existing.cycleEntries) ? [...existing.cycleEntries] : []
  const incomingCycles = Array.isArray(incoming.userCycles) ? incoming.userCycles : []
  const incomingCycleEntries = Array.isArray(incoming.cycleEntries) ? incoming.cycleEntries : []

  const mergedCycleIdByIncomingCycleId = new Map()
  const matchedCyclePairs = []
  for (const incomingCycle of incomingCycles) {
    const matchingCycle = mergedCycles.find((oneCycle) => oneCycle.id === incomingCycle.id)
      || mergedCycles.find((oneCycle) => incomingCycle.createdFromPreset
        && oneCycle.createdFromPreset === incomingCycle.createdFromPreset)
    if (matchingCycle) matchedCyclePairs.push([matchingCycle, incomingCycle])
    else mergedCycles.push(incomingCycle)
    mergedCycleIdByIncomingCycleId.set(incomingCycle.id, (matchingCycle || incomingCycle).id)
  }

  const mergedReadingIds = new Set(mergedCycleEntries.map((oneReading) => oneReading.id))
  for (const incomingReading of incomingCycleEntries) {
    if (mergedReadingIds.has(incomingReading.id)) continue
    mergedReadingIds.add(incomingReading.id)
    mergedCycleEntries.push({
      ...incomingReading,
      cycleId: mergedCycleIdByIncomingCycleId.get(incomingReading.cycleId) || incomingReading.cycleId
    })
  }

  for (const [matchingCycle, incomingCycle] of matchedCyclePairs) {
    const cycleIndex = mergedCycles.findIndex((oneCycle) => oneCycle.id === matchingCycle.id)
    mergedCycles[cycleIndex] = mergePeriodsOfCycle(mergedCycles[cycleIndex], incomingCycle, mergedCycleEntries)
  }

  return { userCycles: mergedCycles, cycleEntries: mergedCycleEntries }
}
