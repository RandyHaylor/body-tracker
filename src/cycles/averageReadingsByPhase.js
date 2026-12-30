// The average of any readings by the phase their date falls in, over the cycles
// that count. The readings can be about anything; nothing here knows what.
//   readings: [{ calendarDate, value }]
// Returns { [phaseType]: { averageValue (one decimal), readingCount } }; a phase
// without readings is not in it. all: the same over whole cycles.

import { listCountedCycleStartDates } from './listCountedCycleStartDates.js'

export function averageReadingsByPhase(cyclePhases, cycleRounds, readings) {
  const countedStartDates = listCountedCycleStartDates(cycleRounds)
  const valuesByPhase = {}
  const wholeCycles = cycleRounds.map(({ startDate, endDate }) => ({ type: 'all', startDate, endDate, cycleStartDate: startDate }))
  for (const { type, startDate, endDate, cycleStartDate } of cyclePhases.concat(wholeCycles)) {
    if (!countedStartDates.has(cycleStartDate)) continue
    const valuesInPhase = readings
      .filter(({ calendarDate }) => calendarDate >= startDate && calendarDate <= endDate)
      .map(({ value }) => value)
    if (valuesInPhase.length > 0) valuesByPhase[type] = (valuesByPhase[type] || []).concat(valuesInPhase)
  }
  return Object.fromEntries(Object.entries(valuesByPhase).map(([phaseType, values]) => [phaseType, {
    averageValue: Math.round(values.reduce((valueSum, oneValue) => valueSum + oneValue, 0) / values.length * 10) / 10,
    readingCount: values.length
  }]))
}
