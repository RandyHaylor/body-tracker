// The phases so far, for a graph. What the person marked is apart from what is only
// estimated: a period whose last days are an estimate gives two.
// Returns [{ type, startDate, endDate (null: still going), isEstimated }], by date.

import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'

export function listPhaseBands(cyclePhases) {
  return cyclePhases.filter(({ type, state }) => type !== 'unknown' && state !== 'future').flatMap(function splitPhase({ type, startDate, endDate, lastFlowDate }) {
    if (!lastFlowDate) return [{ type, startDate, endDate, isEstimated: true }]
    const markedBand = { type, startDate, endDate: lastFlowDate, isEstimated: false }
    return endDate === lastFlowDate ? [markedBand] : [markedBand, { type, startDate: addCalendarDaysToDateString(lastFlowDate, 1), endDate, isEstimated: true }]
  })
}
