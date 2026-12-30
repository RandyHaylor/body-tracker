// The averages during each phase, for the doctor report (user, 2026-12-27): only of
// what is included in it, and only from finished cycles completely between its
// dates. The app itself shows them with renderPhaseStatistics.
//   phaseTypes: which phases, of 'menstrual', 'follicular' and 'luteal'
//   cycleWords: see readCycleWords
//   temperatureReadings: see listTemperatureReadings
// Returns { cycleCount, hasEstimatedPhases, rows: [{ nameText, averageText }] }.

import { averageReadingsByPhase } from '../cycles/averageReadingsByPhase.js'
import { convertIsoTimestampToLocalCalendarDateString } from '../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { listCountedCycleStartDates } from '../cycles/listCountedCycleStartDates.js'
import { listCycleRoundsFromPhases } from '../cycles/listCycleRoundsFromPhases.js'
import { summarizeSymptomsByPhase } from '../cycles/summarizeSymptomsByPhase.js'
import { describeAverage } from '../ui/formatting/describeAverage.js'

export function listPhaseAverages({ cycle, cyclePhases, listedItems, temperatureReadings, temperatureUnit, includedKeys, phaseTypes, cycleWords, startDate, endDate }) {
  const cycleRounds = listCycleRoundsFromPhases(cyclePhases, cycle.periods)
    .filter((oneRound) => oneRound.endDate !== null && oneRound.startDate >= startDate && oneRound.endDate <= endDate)
  const includedItems = listedItems.filter((oneItem) => includedKeys.has(oneItem.symptomKey))
  // However often something happened: here only the averages matter.
  const { phases } = summarizeSymptomsByPhase(cyclePhases, cycleRounds, includedItems, Infinity)
  const temperatures = averageReadingsByPhase(cyclePhases, cycleRounds, temperatureReadings
    .filter((oneReading) => includedKeys.has('topic ' + oneReading.topicId))
    .map(({ timestamp, temperature }) => ({ calendarDate: convertIsoTimestampToLocalCalendarDateString(timestamp), value: temperature })))

  return {
    cycleCount: listCountedCycleStartDates(cycleRounds).size,
    hasEstimatedPhases: phaseTypes.some((oneType) => oneType !== 'menstrual'),
    rows: phases.filter((onePhase) => phaseTypes.includes(onePhase.type)).flatMap(({ type, symptomsWithOnlyAverage }) => {
      const symptomRows = symptomsWithOnlyAverage.flatMap(({ symptomName, averages }) => averages.map((oneAverage) => ({
        nameText: cycleWords[type] + ' · ' + symptomName + (oneAverage.name === symptomName ? '' : ', ' + oneAverage.name),
        averageText: describeAverage(oneAverage)
      })))
      if (!temperatures[type]) return symptomRows
      const { averageValue, readingCount } = temperatures[type]
      return symptomRows.concat([{
        nameText: cycleWords[type] + ' · Temperature',
        averageText: 'average ' + averageValue + ' °' + temperatureUnit + ' from ' + readingCount + (readingCount === 1 ? ' reading' : ' readings')
      }])
    })
  }
}
