// Adds a period that is confirmed: by flow that fits, by the user's answer, or
// by hand. If periods may be missing before it, estimates for them are stored
// with it, still marked predicted (see estimatePeriodsInGap); stored predictions
// too close to it give way. If the user was not having periods, that break ends
// here and the cycle starts over.
// Returns { periods, breaks, missedPeriodsToAskAbout }: null, or the new estimates
// { earlierStartDate, laterStartDate, estimates: [{ startDate, endDate }] }.
// Estimates that were there before are not asked about again.

import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { estimatePeriodsInGap } from './estimatePeriodsInGap.js'
import { findOpenBreak } from './findOpenBreak.js'
import { keepPeriodsApart } from './keepPeriodsApart.js'
import { readAcceptedCycleLengths } from './readAcceptedCycleLengths.js'

// The estimates between the last known period and the added one, and which are new.
function estimateMissedPeriods(cycle, periods, startDate) {
  const knownPeriods = periods.filter((onePeriod) => !onePeriod.isPredicted && onePeriod.startDate < startDate)
  const earlierPeriod = knownPeriods[knownPeriods.length - 1]
  if (!earlierPeriod) return { storedEstimates: [], newEstimates: [] }
  const storedEstimates = periods.filter(
    (onePeriod) => onePeriod.isPredicted && onePeriod.startDate > earlierPeriod.startDate && onePeriod.startDate < startDate
  )
  const containsBreak = (cycle.breaks || []).some((oneBreak) => oneBreak.startDate > earlierPeriod.startDate && oneBreak.startDate <= startDate)
  const { maximumDays } = readAcceptedCycleLengths(cycle)
  const startDates = [earlierPeriod, ...storedEstimates].map((onePeriod) => onePeriod.startDate).concat([startDate])
  const storedOnesStillFit = storedEstimates.length > 0 && startDates.slice(1).every(
    (oneDate, dateIndex) => countCalendarDaysBetweenDateStrings(startDates[dateIndex], oneDate) <= maximumDays
  )
  if (containsBreak || storedOnesStillFit) return { storedEstimates: [], newEstimates: [] }
  return {
    storedEstimates,
    newEstimates: estimatePeriodsInGap(periods.filter((onePeriod) => onePeriod.startDate <= earlierPeriod.startDate), startDate, cycle)
  }
}

export function addConfirmedPeriod(cycle, addedPeriod) {
  const { startDate } = addedPeriod
  const { minimumDays } = readAcceptedCycleLengths(cycle)
  const periods = (cycle.periods || []).filter((onePeriod) => !onePeriod.isPredicted
    || Math.abs(countCalendarDaysBetweenDateStrings(onePeriod.startDate, startDate)) >= minimumDays)
  const openBreak = findOpenBreak(cycle)
  // "I did not have a period" does not hold any more if one is added in that gap.
  const checkWhetherIsRefuted = ({ isMissedPeriod, startDate: breakStart, endDate: breakEnd }) => isMissedPeriod && startDate < breakEnd
    && periods.every((onePeriod) => onePeriod.isPredicted || onePeriod.startDate >= breakStart || onePeriod.startDate < startDate)
  const breaks = (cycle.breaks || []).filter((oneBreak) => !checkWhetherIsRefuted(oneBreak))
    .map((oneBreak) => (oneBreak === openBreak && startDate >= oneBreak.startDate ? { ...oneBreak, endDate: startDate } : oneBreak))

  const { storedEstimates, newEstimates } = estimateMissedPeriods({ ...cycle, breaks }, periods, startDate)
  const missedPeriodsToAskAbout = newEstimates.length === 0 ? null : {
    earlierStartDate: periods.filter((onePeriod) => !onePeriod.isPredicted && onePeriod.startDate < startDate).pop().startDate,
    laterStartDate: startDate,
    estimates: newEstimates.map((oneEstimate) => ({ startDate: oneEstimate.startDate, endDate: oneEstimate.endDate }))
  }
  return {
    periods: keepPeriodsApart(periods.filter((onePeriod) => !storedEstimates.includes(onePeriod)).concat(newEstimates, [addedPeriod])),
    breaks,
    missedPeriodsToAskAbout
  }
}
