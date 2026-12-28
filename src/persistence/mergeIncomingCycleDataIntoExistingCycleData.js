// Pure function: merges the cycle parts of UserData (userCycles, removedCycles,
// cycleEntries).
//   - A cycle matches by id, or by preset (only one Menstrual Cycle exists per
//     user). Existing wins; from the incoming copy only periods are taken.
//   - Incoming periods are added unless the existing cycle already says something
//     about those days: a period, or bleeding that is not part of one.
//   - Incoming readings are re-pointed at the matched existing cycle, since
//     each device generated its own cycle id.
//   - Whether a matched cycle is tracked or removed is decided here, not by the
//     incoming copy; either way its kept data is merged.
//   - Readings dedupe by id, so merging the same backup twice adds nothing.
//   - Missing or malformed lists count as empty.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { adjustPeriodsToLoggedFlow } from '../cycles/adjustPeriodsToLoggedFlow.js'
import { checkWhetherDateSpansTouch } from '../cycles/checkWhetherDateSpansTouch.js'
import { countCalendarDaysBetweenDateStrings } from '../cycles/countCalendarDaysBetweenDateStrings.js'
import { listFlowDatesFromCycleEntries } from '../cycles/listFlowDatesFromCycleEntries.js'
import { listNotPeriodSpans } from '../cycles/listNotPeriodSpans.js'

function mergePeriodsOfCycle(existingCycle, incomingCycle, existingCycleEntries, mergedCycleEntries) {
  const incomingPeriods = incomingCycle.periods || []
  const incomingRemovedPredictions = incomingCycle.removedPredictions || []
  const incomingBreaks = incomingCycle.breaks || []
  if (incomingBreaks.length + incomingPeriods.length + incomingRemovedPredictions.length === 0) return existingCycle
  const existingPeriods = existingCycle.periods || []
  const existingSpans = existingPeriods.concat(listNotPeriodSpans(existingCycleEntries, existingCycle.id))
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
    removedPredictions: [...new Set((existingCycle.removedPredictions || []).concat(incomingRemovedPredictions))].sort()
  }
}

export function mergeIncomingCycleDataIntoExistingCycleData(existing, incoming) {
  const existingRemovedCycles = Array.isArray(existing.removedCycles) ? existing.removedCycles : []
  const removedCycleIds = new Set(existingRemovedCycles.map((oneCycle) => oneCycle.id))
  // Tracked ones first: they match before removed ones.
  const mergedCycles = (Array.isArray(existing.userCycles) ? existing.userCycles : []).concat(existingRemovedCycles)
  const mergedCycleEntries = Array.isArray(existing.cycleEntries) ? [...existing.cycleEntries] : []
  const incomingRemovedCycles = Array.isArray(incoming.removedCycles) ? incoming.removedCycles : []
  const incomingCycles = (Array.isArray(incoming.userCycles) ? incoming.userCycles : []).concat(incomingRemovedCycles)
  const incomingCycleEntries = Array.isArray(incoming.cycleEntries) ? incoming.cycleEntries : []

  const mergedCycleIdByIncomingCycleId = new Map()
  const matchedCyclePairs = []
  for (const incomingCycle of incomingCycles) {
    const matchingCycle = mergedCycles.find((oneCycle) => oneCycle.id === incomingCycle.id)
      || mergedCycles.find((oneCycle) => incomingCycle.createdFromPreset
        && oneCycle.createdFromPreset === incomingCycle.createdFromPreset)
    if (matchingCycle) matchedCyclePairs.push([matchingCycle, incomingCycle])
    else {
      mergedCycles.push(incomingCycle)
      if (incomingRemovedCycles.includes(incomingCycle)) removedCycleIds.add(incomingCycle.id)
    }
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
    mergedCycles[cycleIndex] = mergePeriodsOfCycle(mergedCycles[cycleIndex], incomingCycle, existing.cycleEntries, mergedCycleEntries)
  }

  return {
    userCycles: mergedCycles.filter((oneCycle) => !removedCycleIds.has(oneCycle.id)),
    ...(removedCycleIds.size > 0 ? { removedCycles: mergedCycles.filter((oneCycle) => removedCycleIds.has(oneCycle.id)) } : {}),
    cycleEntries: mergedCycleEntries
  }
}
