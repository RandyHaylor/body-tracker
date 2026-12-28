// After the user entered or removed start dates, any number at once: the estimates
// between known periods. Where two are neighbors that were none before, periods may
// be missing between them (see estimatePeriodsInGap), and the user is asked about
// estimates that are new. Everywhere else it is as it was before, also after a date
// was entered and removed again.
//   cycleBefore: the cycle before the change
// Returns { periods, breaks, missedPeriods: [{ earlierStartDate, laterStartDate,
// estimates: [{ startDate, endDate }] }] }, one for each gap to ask about.

import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { estimatePeriodsInGap } from './estimatePeriodsInGap.js'
import { keepPeriodsApart } from './keepPeriodsApart.js'
import { listNeighborPeriods } from './listNeighborPeriods.js'
import { readAcceptedCycleLengths } from './readAcceptedCycleLengths.js'

export function fillGapsBesideNewStarts(cycleBefore, cycle) {
  const periods = cycle.periods || []
  const periodsBefore = cycleBefore.periods || []
  const breaks = [...(cycle.breaks || [])]
  const { maximumDays } = readAcceptedCycleLengths(cycle)
  const missedPeriods = []

  const estimates = listNeighborPeriods(cycleBefore, cycle).flatMap(({ earlierPeriod, laterPeriod, isNew }) => {
    const isInGap = ({ startDate }) => startDate > earlierPeriod.startDate && startDate < laterPeriod.startDate
    const listEstimatesInGap = (withEstimates) => withEstimates.filter((onePeriod) => onePeriod.isPredicted && isInGap(onePeriod))
    if (!isNew) {
      const isKnown = (oneBreak) => breaks.some((otherBreak) => otherBreak.startDate === oneBreak.startDate)
      breaks.push(...(cycleBefore.breaks || []).filter((oneBreak) => isInGap(oneBreak) && !isKnown(oneBreak)))
      return listEstimatesInGap(periodsBefore)
    }

    const storedEstimates = listEstimatesInGap(periods)
    const startDates = [earlierPeriod, ...storedEstimates, laterPeriod].map((onePeriod) => onePeriod.startDate)
    const storedOnesFit = storedEstimates.length > 0 && startDates.slice(1).every(
      (oneDate, dateIndex) => countCalendarDaysBetweenDateStrings(startDates[dateIndex], oneDate) <= maximumDays
    )
    const estimatesInGap = storedOnesFit || breaks.some(isInGap)
      ? storedEstimates
      : estimatePeriodsInGap(periods.filter((onePeriod) => onePeriod.startDate <= earlierPeriod.startDate), laterPeriod.startDate, cycle)
    const wasThere = ({ startDate }) => periodsBefore.some((onePeriod) => onePeriod.isPredicted && onePeriod.startDate === startDate)
    if (!estimatesInGap.every(wasThere)) {
      missedPeriods.push({
        earlierStartDate: earlierPeriod.startDate, laterStartDate: laterPeriod.startDate,
        estimates: estimatesInGap.map(({ startDate, endDate }) => ({ startDate, endDate }))
      })
    }
    return estimatesInGap
  })
  return {
    periods: keepPeriodsApart(periods.filter((onePeriod) => !onePeriod.isPredicted).concat(estimates)),
    breaks: breaks.sort((leftBreak, rightBreak) => leftBreak.startDate.localeCompare(rightBreak.startDate)),
    missedPeriods
  }
}
