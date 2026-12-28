// Works out every phase of a cycle, from its first reading to as far ahead as
// predictions go. Phases are never stored; the known periods they start from
// are (cycle.periods), and predictPeriodsAhead fills in the rest. Flow outside
// a period changes no phase. Returned in order, without gaps or overlaps:
//   { type: 'menstrual' | 'follicular' | 'luteal' | 'unknown',
//     startDate, endDate (null: no known end),
//     lastFlowDate (menstrual only: later days are estimated; null: predicted),
//     startIsEstimated, endIsEstimated,
//     cycleStartDate (null: not in a known or predicted cycle),
//     cycleStartIsPredicted, cycleEndIsPredicted,
//     touchesCloseStart?: its cycle is ignored in averages (see listFinishedCycles),
//     isBreak?: nothing was logged for longer than the app estimates ahead, or
//               "Not having periods" follows,
//     state: 'past' | 'current' | 'future' }
// Estimates after the last known period go away once that time has passed (user,
// 2026-12-27). Luteal is counted back from the next period start. Where that is not known
// the phase is 'unknown', never guessed.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { convertIsoTimestampToLocalCalendarDateString } from './convertIsoTimestampToLocalCalendarDateString.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { findBlockingBreak } from './findBlockingBreak.js'
import { listFinishedCycles } from './listFinishedCycles.js'
import { predictNextPeriodRange } from './predictNextPeriodRange.js'
import { predictPeriodsAhead } from './predictPeriodsAhead.js'
import { readPredictAheadDays } from './readPredictAheadDays.js'

const pickLaterDate = (firstDate, secondDate) => (firstDate > secondDate ? firstDate : secondDate)
const pickEarlierDate = (firstDate, secondDate) => (firstDate < secondDate ? firstDate : secondDate)

// The last day of a known period: the one the user set, else the last logged
// flow, or the entered usual length if that is later, but never on or after a
// day logged as flow "none". null: still going, with no usual length to go by.
function findPeriodEndDate(period, usualPeriodLengthDays, flowFreeDates, todayDate) {
  if (period.isPredicted || period.endIsSetByUser) return period.endDate
  if (!usualPeriodLengthDays) return period.endDate >= todayDate ? null : period.endDate
  const usualEndDate = addCalendarDaysToDateString(period.startDate, usualPeriodLengthDays - 1)
  const firstFlowFreeDate = flowFreeDates.find((oneDate) => oneDate > period.endDate && oneDate <= todayDate)
  const latestPossibleEndDate = firstFlowFreeDate
    ? pickEarlierDate(usualEndDate, addCalendarDaysToDateString(firstFlowFreeDate, -1))
    : usualEndDate
  return pickLaterDate(period.endDate, latestPossibleEndDate)
}

const NOTHING_KNOWN = { nextStartDate: null, expectedDate: null, lastPredictedDate: null }

// Where the last cycle would end. nextStartDate null: nothing to go by.
function estimateEndOfLastCycle(knownPeriods, cycle, todayDate) {
  const nextPrediction = predictNextPeriodRange(knownPeriods, cycle)
  if (!nextPrediction) return NOTHING_KNOWN
  const { expectedDate, latestDate } = nextPrediction
  if (cycle.predictionsAreShown === false) {
    // Only used for the phase today, and never past the expected range.
    if (todayDate > latestDate) return NOTHING_KNOWN
    return { nextStartDate: pickLaterDate(expectedDate, addCalendarDaysToDateString(todayDate, 1)), expectedDate, lastPredictedDate: null }
  }
  const lastKnownStartDate = knownPeriods[knownPeriods.length - 1].startDate
  const cycleLengthDays = countCalendarDaysBetweenDateStrings(lastKnownStartDate, expectedDate)
  const predictAheadDays = readPredictAheadDays(cycle)
  const firstStartNotPredicted = addCalendarDaysToDateString(
    lastKnownStartDate, (Math.floor(predictAheadDays / cycleLengthDays) + 1) * cycleLengthDays
  )
  return {
    nextStartDate: firstStartNotPredicted,
    expectedDate: firstStartNotPredicted,
    lastPredictedDate: addCalendarDaysToDateString(lastKnownStartDate, predictAheadDays)
  }
}

export function listCyclePhases(cycleEntries, cycle, todayDate) {
  if (!cycle) return []
  const usualPeriodLengthDays = (cycle.setupAnswers || {}).usualPeriodLengthDays
  const ownEntries = (cycleEntries || []).filter((oneEntry) => oneEntry && oneEntry.cycleId === cycle.id)
  const readingDates = ownEntries
    .map((oneEntry) => convertIsoTimestampToLocalCalendarDateString(oneEntry.when))
    .filter((oneDate) => oneDate <= todayDate)
    .sort()
  const flowFreeDates = ownEntries
    .filter((oneEntry) => oneEntry.item === 'flow' && oneEntry.value === 'none')
    .map((oneEntry) => convertIsoTimestampToLocalCalendarDateString(oneEntry.when))
    .sort()
  const knownPeriods = (cycle.periods || []).filter(
    (onePeriod) => onePeriod.startDate <= todayDate && !(onePeriod.isPredicted && cycle.predictionsAreShown === false)
  )

  const cyclePhases = []
  function appendPhase(phaseType, startDate, endDate, phaseDetails) {
    if (endDate !== null && endDate < startDate) return
    cyclePhases.push({
      type: phaseType, startDate, endDate, startIsEstimated: false, endIsEstimated: false,
      cycleStartIsPredicted: false, cycleEndIsPredicted: false, ...phaseDetails
    })
  }
  function addStates(phases) {
    return phases.map((onePhase) => {
      let phaseState = 'current'
      if (onePhase.startDate > todayDate) phaseState = 'future'
      else if (onePhase.endDate !== null && onePhase.endDate < todayDate) phaseState = 'past'
      return { ...onePhase, state: phaseState }
    })
  }

  if (knownPeriods.length === 0) {
    if (readingDates.length > 0) appendPhase('unknown', readingDates[0], null, { cycleStartDate: null })
    return addStates(cyclePhases)
  }
  const firstPeriodStartDate = knownPeriods[0].startDate
  if (readingDates.length > 0 && readingDates[0] < firstPeriodStartDate) {
    appendPhase('unknown', readingDates[0], addCalendarDaysToDateString(firstPeriodStartDate, -1), { cycleStartDate: null })
  }

  const lutealLengthDays = loadMenstrualCyclePolicyRuleValuesById('menstrual.luteal.estimatedLengthDays').days
  const isBreakByNow = cycle.predictionsAreShown !== false
    && todayDate > addCalendarDaysToDateString(knownPeriods[knownPeriods.length - 1].startDate, readPredictAheadDays(cycle))
  const allPeriods = knownPeriods
    .concat((isBreakByNow ? [] : predictPeriodsAhead(knownPeriods, cycle)).map((onePeriod) => ({ ...onePeriod, isPredicted: true })))
    .sort((leftPeriod, rightPeriod) => (leftPeriod.startDate < rightPeriod.startDate ? -1 : 1))
  const blockingBreak = findBlockingBreak(knownPeriods, cycle)
  const lastCycleEstimate = isBreakByNow || blockingBreak ? NOTHING_KNOWN : estimateEndOfLastCycle(knownPeriods, cycle, todayDate)
  // Followed by a break: the phases up to the next period are not known.
  const finishedCycles = listFinishedCycles(knownPeriods, cycle)
  const startDatesBeforeBreak = new Set(
    finishedCycles.filter((oneCycle) => oneCycle.isInterrupted).map((oneCycle) => oneCycle.startDate)
  )

  const ignoredStartDates = new Set(finishedCycles.filter((oneCycle) => oneCycle.touchesCloseStart).map((oneCycle) => oneCycle.startDate))

  allPeriods.forEach((onePeriod, periodIndex) => {
    const cycleStartDate = onePeriod.startDate
    const nextPeriod = allPeriods[periodIndex + 1] || null
    // The day the next period starts (or is expected), and whether to trust it.
    const nextStartDate = nextPeriod ? nextPeriod.startDate : lastCycleEstimate.nextStartDate
    const phasesAreKnown = nextPeriod
      ? !startDatesBeforeBreak.has(cycleStartDate)
      : nextStartDate !== null
    const cycleEndIsPredicted = nextPeriod ? Boolean(nextPeriod.isPredicted) : nextStartDate !== null
    const cycleDetails = {
      cycleStartDate, cycleStartIsPredicted: Boolean(onePeriod.isPredicted), cycleEndIsPredicted,
      ...(ignoredStartDates.has(cycleStartDate) ? { touchesCloseStart: true } : {})
    }
    const lastDateBeforeNextPeriod = nextStartDate ? addCalendarDaysToDateString(nextStartDate, -1) : null

    let periodEndDate = findPeriodEndDate(onePeriod, usualPeriodLengthDays, flowFreeDates, todayDate)
    if (periodEndDate === null && phasesAreKnown) periodEndDate = todayDate
    if (periodEndDate !== null && lastDateBeforeNextPeriod) {
      periodEndDate = pickEarlierDate(periodEndDate, lastDateBeforeNextPeriod)
    }
    const periodEndIsEstimated = Boolean(onePeriod.isPredicted) || (periodEndDate !== null && !onePeriod.endIsSetByUser
      && (periodEndDate > onePeriod.endDate || periodEndDate >= todayDate))
    appendPhase('menstrual', cycleStartDate, periodEndDate, {
      ...cycleDetails,
      lastFlowDate: onePeriod.isPredicted ? null : onePeriod.endDate,
      startIsEstimated: Boolean(onePeriod.isPredicted),
      endIsEstimated: periodEndIsEstimated
    })
    if (periodEndDate === null) return

    const dateAfterPeriod = addCalendarDaysToDateString(periodEndDate, 1)
    if (!phasesAreKnown) {
      if (nextStartDate || dateAfterPeriod <= todayDate) {
        appendPhase('unknown', dateAfterPeriod, lastDateBeforeNextPeriod, {
          ...cycleDetails, startIsEstimated: periodEndIsEstimated, ...(isBreakByNow && !nextPeriod ? { isBreak: true } : {})
        })
      }
      return
    }
    // Late with predictions turned off: luteal simply goes on.
    const lutealStartDate = addCalendarDaysToDateString(
      nextPeriod ? nextStartDate : lastCycleEstimate.expectedDate, -lutealLengthDays
    )
    const shownLutealStartDate = pickLaterDate(lutealStartDate, dateAfterPeriod)
    appendPhase('follicular', dateAfterPeriod, addCalendarDaysToDateString(shownLutealStartDate, -1), {
      ...cycleDetails, startIsEstimated: periodEndIsEstimated, endIsEstimated: true
    })
    appendPhase('luteal', shownLutealStartDate, lastDateBeforeNextPeriod, {
      ...cycleDetails, startIsEstimated: true, endIsEstimated: cycleEndIsPredicted
    })
  })

  // Nothing is claimed past the last day the setting allows, or from the day
  // "Not having periods" begins. What was logged before stays.
  const lastDateBeforeBreak = blockingBreak && pickLaterDate(
    addCalendarDaysToDateString(blockingBreak.startDate, -1), knownPeriods[knownPeriods.length - 1].endDate
  )
  const lastShownDates = [lastCycleEstimate.lastPredictedDate, lastDateBeforeBreak].filter(Boolean)
  const lastShownDate = lastShownDates.length > 0 ? lastShownDates.sort()[0] : null
  const trimmedPhases = lastShownDate === null ? cyclePhases : cyclePhases
    .filter((onePhase) => onePhase.startDate <= lastShownDate)
    .map((onePhase) => (onePhase.endDate === null || onePhase.endDate > lastShownDate
      ? { ...onePhase, endDate: lastShownDate, endIsEstimated: lastShownDate !== onePhase.lastFlowDate }
      : onePhase))
  const { cycleStartDate: lastCycleStartDate } = trimmedPhases[trimmedPhases.length - 1]
  const breakHasBegun = lastShownDate !== null && lastShownDate === lastDateBeforeBreak && todayDate > lastShownDate
  const shownPhases = breakHasBegun
    ? trimmedPhases.map((onePhase) => (onePhase.cycleStartDate === lastCycleStartDate ? { ...onePhase, isBreak: true } : onePhase))
    : trimmedPhases
  if (lastShownDate !== null && todayDate > lastShownDate) {
    shownPhases.push({
      type: 'unknown', startDate: addCalendarDaysToDateString(lastShownDate, 1), endDate: null, startIsEstimated: false,
      endIsEstimated: false, cycleStartIsPredicted: false, cycleEndIsPredicted: false, cycleStartDate: null
    })
  }
  if (cycle.predictionsAreShown === false) {
    // No phases to come, and no expected end for the current one.
    return addStates(shownPhases)
      .filter((onePhase) => onePhase.state !== 'future')
      .map((onePhase) => (onePhase.state === 'current' ? { ...onePhase, endDate: null, endIsEstimated: false } : onePhase))
  }
  return addStates(shownPhases)
}
