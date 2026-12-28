// After two versions of a cycle were merged by ID: works out again what the app
// itself concludes from the merged bleeding. Dates the user reported never move, and
// no two reported periods become one, however close they are.
//   - The open last day of a reported period follows the bleeding.
//   - A period the app found stays while its bleeding is there, unless that bleeding
//     goes on from a reported period. What both devices found in the same bleeding is
//     one period, with the smaller ID.
//   - Bleeding without a period is looked at as if it was just logged. What would
//     bring up a question stays as it is. A period found now gets its ID from the
//     first flow entry in it, so that it is the same on every device.
//   - Estimates are worked out new for every gap. "I did not have a period" stops
//     them only if no period starts in its days; it is not changed here.
//   cycle: periods of both sides, reported and found, in any order; merged breaks and settings
//   cycleEntries: the merged ones
// Returns { periods, cycleEntries }, always the same for the same content.
// Doing it twice changes nothing.

import { adjustPeriodsToLoggedFlow } from './adjustPeriodsToLoggedFlow.js'
import { applyLoggedFlowToPeriods } from './applyLoggedFlowToPeriods.js'
import { attachRecordedBreaks } from './attachRecordedBreaks.js'
import { checkWhetherDateSpansTouch } from './checkWhetherDateSpansTouch.js'
import { fillGapsBesideNewStarts } from './fillGapsBesideNewStarts.js'
import { groupDatesIntoBleedings } from './groupDatesIntoBleedings.js'
import { keepPeriodsApart } from './keepPeriodsApart.js'
import { listFlowDatesFromCycleEntries } from './listFlowDatesFromCycleEntries.js'

const isKnown = (onePeriod) => !onePeriod.isPredicted
const isInside = (calendarDate, { startDate, endDate }) => calendarDate >= startDate && calendarDate <= endDate
const sortByStart = (periods) => [...periods].sort(
  (leftPeriod, rightPeriod) => (leftPeriod.startDate + ' ' + (leftPeriod.id || '')).localeCompare(rightPeriod.startDate + ' ' + (rightPeriod.id || ''))
)

// The user set a date, said that bleeding belongs to it, marked its cycle as unusual, or
// kept it beside another one.
function checkWhetherUserSpokeOfIt(onePeriod, closeStartDatesKept) {
  return Boolean(onePeriod.startIsSetByUser || onePeriod.endIsSetByUser || onePeriod.isConfirmedByUser || onePeriod.isOutlier)
    || closeStartDatesKept.some((oneAnswer) => oneAnswer.split(',').includes(onePeriod.startDate))
}

// Found periods with days in the same bleeding are one.
function joinFoundPeriods(foundPeriods, flowDates) {
  const bleedings = groupDatesIntoBleedings(flowDates)
  const joinedPeriods = []
  for (const onePeriod of sortByStart(foundPeriods)) {
    const ownDates = flowDates.filter((oneDate) => isInside(oneDate, onePeriod))
    const ownBleedings = bleedings.filter((oneBleeding) => ownDates.some((oneDate) => isInside(oneDate, oneBleeding)))
    const sameOne = joinedPeriods.find((oneJoined) => oneJoined.ownBleedings.some((oneBleeding) => ownBleedings.includes(oneBleeding)))
    if (!sameOne) {
      joinedPeriods.push({ period: onePeriod, ownBleedings })
      continue
    }
    const { period } = sameOne
    const smallerId = [period.id, onePeriod.id].filter(Boolean).sort()[0]
    const withSmallerId = period.id === smallerId ? period : onePeriod
    sameOne.period = { ...withSmallerId, startDate: period.startDate, endDate: period.endDate > onePeriod.endDate ? period.endDate : onePeriod.endDate }
    sameOne.ownBleedings.push(...ownBleedings)
  }
  return joinedPeriods.map((oneJoined) => oneJoined.period)
}

function buildFoundPeriodId({ startDate }, cycleId, cycleEntries) {
  const firstEntryIds = cycleEntries.filter((oneEntry) => listFlowDatesFromCycleEntries([oneEntry], cycleId).includes(startDate)).map((oneEntry) => oneEntry.id)
  return 'found-' + firstEntryIds.sort()[0]
}

export function workOutPeriodsAfterMerge(cycle, cycleEntries) {
  const usualPeriodLengthDays = (cycle.setupAnswers || {}).usualPeriodLengthDays
  const flowDates = listFlowDatesFromCycleEntries(cycleEntries, cycle.id)
  const mergedPeriods = sortByStart((cycle.periods || []).filter(isKnown))
  const reportedOnes = mergedPeriods.filter((onePeriod) => checkWhetherUserSpokeOfIt(onePeriod, cycle.closeStartDatesKept || []))
  let foundPeriods = mergedPeriods.filter((onePeriod) => !reportedOnes.includes(onePeriod))

  // Until no found period goes on from a reported one.
  let reportedPeriods = reportedOnes
  let foundCount
  do {
    foundCount = foundPeriods.length
    foundPeriods = foundPeriods.filter((oneFound) => !reportedPeriods.some((oneReported) => checkWhetherDateSpansTouch(oneReported, oneFound)))
    reportedPeriods = adjustPeriodsToLoggedFlow(
      reportedOnes, flowDates.filter((oneDate) => !foundPeriods.some((oneFound) => isInside(oneDate, oneFound))), usualPeriodLengthDays
    )
  } while (foundPeriods.length < foundCount)

  const freeFlowDates = flowDates.filter((oneDate) => !reportedPeriods.some((oneReported) => isInside(oneDate, oneReported)))
  let periods = keepPeriodsApart(reportedPeriods.concat(
    adjustPeriodsToLoggedFlow(joinFoundPeriods(foundPeriods, freeFlowDates), freeFlowDates, usualPeriodLengthDays)
  ))
  let changedEntries = cycleEntries

  const describeState = () => JSON.stringify([periods, changedEntries])
  let stateBefore
  do {
    stateBefore = describeState()
    const entriesInOrder = [...changedEntries].sort((leftEntry, rightEntry) => (leftEntry.when + ' ' + leftEntry.id).localeCompare(rightEntry.when + ' ' + rightEntry.id))
    for (const { id: entryId } of entriesInOrder) {
      const flowResult = applyLoggedFlowToPeriods({ ...cycle, periods }, changedEntries, changedEntries.find((oneEntry) => oneEntry.id === entryId))
      periods = flowResult.periods.filter(isKnown)
      changedEntries = flowResult.cycleEntries
    }
  } while (describeState() !== stateBefore)

  const periodsWithIds = periods.map((onePeriod) => (onePeriod.id ? onePeriod : { ...onePeriod, id: buildFoundPeriodId(onePeriod, cycle.id, changedEntries) }))
  const breaks = (cycle.breaks || []).filter((oneBreak) => !periods.some((onePeriod) => onePeriod.startDate >= oneBreak.startDate && onePeriod.startDate < oneBreak.endDate))
  const filledFields = fillGapsBesideNewStarts({ periods: [] }, { ...attachRecordedBreaks(cycle, changedEntries), periods: periodsWithIds, breaks })
  return { periods: filledFields.periods, cycleEntries: changedEntries }
}
