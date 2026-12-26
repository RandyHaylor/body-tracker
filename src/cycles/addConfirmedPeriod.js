// Adds a period that is confirmed: by flow that fits, by the user's answer, or
// by hand. Predicted periods it fits after are kept with it, stored and still
// marked predicted; stored predictions too close to it give way. If the user was
// not having periods, that break ends here and the cycle starts over.
// Returns { periods, breaks }.

import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { findOpenBreak } from './findOpenBreak.js'
import { keepPeriodsApart } from './keepPeriodsApart.js'
import { matchPeriodStartToCycle } from './matchPeriodStartToCycle.js'
import { readAcceptedCycleLengths } from './readAcceptedCycleLengths.js'

export function addConfirmedPeriod(cycle, addedPeriod) {
  const { minimumDays } = readAcceptedCycleLengths(cycle)
  const keptPredictions = matchPeriodStartToCycle(addedPeriod.startDate, cycle).keptPredictions.map(({ startDate, endDate }) => ({
    startDate, endDate, startIsSetByUser: false, endIsSetByUser: false, isPredicted: true
  }))
  const openBreak = findOpenBreak(cycle)
  return {
    periods: keepPeriodsApart((cycle.periods || [])
      .filter((onePeriod) => !onePeriod.isPredicted
        || Math.abs(countCalendarDaysBetweenDateStrings(onePeriod.startDate, addedPeriod.startDate)) >= minimumDays)
      .concat(keptPredictions, [addedPeriod])),
    breaks: (cycle.breaks || []).map((oneBreak) => (oneBreak === openBreak && addedPeriod.startDate >= oneBreak.startDate
      ? { ...oneBreak, endDate: addedPeriod.startDate }
      : oneBreak))
  }
}
