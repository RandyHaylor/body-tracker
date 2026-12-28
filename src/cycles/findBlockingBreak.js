// The "Not having periods" entry after the last known period that stops the
// estimates, until a period is logged (user, 2026-12-27): one without an end, or
// one with an estimated period inside. Others change nothing. null: none.
//   periods: the known periods

import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { findRecordedBreakOnDate } from './findRecordedBreakOnDate.js'
import { predictNextPeriodRange } from './predictNextPeriodRange.js'
import { readPredictAheadDays } from './readPredictAheadDays.js'

export function findBlockingBreak(periods, cycle) {
  const recordedBreaks = cycle.recordedBreaks || []
  if (recordedBreaks.length === 0 || periods.length === 0) return null
  const lastStartDate = periods[periods.length - 1].startDate
  const nextPrediction = predictNextPeriodRange(periods, cycle)
  if (nextPrediction) {
    const cycleLengthDays = countCalendarDaysBetweenDateStrings(lastStartDate, nextPrediction.expectedDate)
    for (let daysAhead = cycleLengthDays; daysAhead <= readPredictAheadDays(cycle); daysAhead += cycleLengthDays) {
      const coveringBreak = findRecordedBreakOnDate(cycle, addCalendarDaysToDateString(lastStartDate, daysAhead))
      if (coveringBreak) return coveringBreak
    }
  }
  return recordedBreaks.find((oneBreak) => oneBreak.endDate === null) || null
}
