// Counts which symptoms tend to fall in which phases, across finished cycles.
// Worked out from dates every time and never stored: a symptom is not attached
// to a phase, its dates just fall somewhere (user, 2026-12-24).
//
//   cyclePhases:  see listCyclePhases
//   cycleRounds:  see listCycleRoundsFromPhases. Left out: unfinished cycles,
//                 cycles the user left out, and those before a break. Cycles with a predicted period
//                 count, and are reported separately.
//   minimumCyclesWithSymptom: see readMinimumCyclesWithSymptom
//   symptoms:     [{ sourceType, symptomKey, symptomName, firstDate, lastDate,
//                    choiceLabel|null, isAbsent,
//                    measurements: [{ name, numericValue, firstDate, lastDate }] }]
// Returns { countedCycleCount, predictedCycleCount, phases: [{ type, symptoms: [{ sourceType, symptomKey,
//   symptomName, timesLogged, cyclesWithSymptom, cycleCount,
//   averages: [{ name, averageValue, entryCount }] (each kind of number apart, over the
//   ones whose dates fall in that phase; a logged 0 counts, though it is no occurrence), usualChoice|null, firstDayOfPhase, lastDayOfPhase }],
//   symptomsWithOnlyAverage: the same, for those with numbers in fewer cycles than
//     that: their averages count from the first one (user, 2026-12-27) }] }

import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { listCountedCycleStartDates } from './listCountedCycleStartDates.js'

const SUMMARIZED_PHASE_TYPES = ['menstrual', 'follicular', 'luteal']

function calculateAverage(numberList) {
  const averageNumber = numberList.reduce((runningSum, oneNumber) => runningSum + oneNumber, 0) / numberList.length
  return Math.round(averageNumber * 10) / 10
}

// null when two choices are equally common.
function findUsualChoice(choiceLabels) {
  const countByLabel = new Map()
  for (const oneLabel of choiceLabels) countByLabel.set(oneLabel, (countByLabel.get(oneLabel) || 0) + 1)
  const sortedCounts = [...countByLabel].sort((leftCount, rightCount) => rightCount[1] - leftCount[1])
  if (sortedCounts.length === 0) return null
  if (sortedCounts.length > 1 && sortedCounts[0][1] === sortedCounts[1][1]) return null
  return sortedCounts[0][0]
}

function averageMeasurements(symptomRecords, phasesOfType) {
  const foundByName = new Map()
  for (const oneRecord of symptomRecords) {
    for (const { name, numericValue, firstDate, lastDate } of oneRecord.measurements) {
      if (!phasesOfType.some((onePhase) => lastDate >= onePhase.startDate && firstDate <= onePhase.endDate)) continue
      if (!foundByName.has(name)) foundByName.set(name, { numericValues: [], records: new Set() })
      foundByName.get(name).numericValues.push(numericValue)
      foundByName.get(name).records.add(oneRecord)
    }
  }
  return [...foundByName].map(([name, { numericValues, records }]) => ({
    name, averageValue: calculateAverage(numericValues), entryCount: records.size
  }))
}

function summarizeOneSymptom(symptomRecords, phasesOfType) {
  let cyclesWithSymptom = 0
  const recordsInPhase = new Set()
  const daysOfPhase = []
  for (const onePhase of phasesOfType) {
    const overlappingRecords = symptomRecords.filter(
      (oneRecord) => !oneRecord.isAbsent && oneRecord.lastDate >= onePhase.startDate && oneRecord.firstDate <= onePhase.endDate
    )
    if (overlappingRecords.length > 0) cyclesWithSymptom += 1
    for (const oneRecord of overlappingRecords) {
      recordsInPhase.add(oneRecord)
      const firstDateInPhase = oneRecord.firstDate > onePhase.startDate ? oneRecord.firstDate : onePhase.startDate
      const lastDateInPhase = oneRecord.lastDate < onePhase.endDate ? oneRecord.lastDate : onePhase.endDate
      daysOfPhase.push(
        countCalendarDaysBetweenDateStrings(onePhase.startDate, firstDateInPhase) + 1,
        countCalendarDaysBetweenDateStrings(onePhase.startDate, lastDateInPhase) + 1
      )
    }
  }
  const countedRecords = [...recordsInPhase]
  return {
    sourceType: symptomRecords[0].sourceType,
    symptomKey: symptomRecords[0].symptomKey,
    symptomName: symptomRecords[0].symptomName,
    timesLogged: countedRecords.length,
    cyclesWithSymptom,
    cycleCount: phasesOfType.length,
    averages: averageMeasurements(symptomRecords, phasesOfType),
    usualChoice: findUsualChoice(countedRecords.map((oneRecord) => oneRecord.choiceLabel).filter(Boolean)),
    firstDayOfPhase: Math.min(...daysOfPhase),
    lastDayOfPhase: Math.max(...daysOfPhase)
  }
}

export function summarizeSymptomsByPhase(cyclePhases, cycleRounds, symptoms, minimumCyclesWithSymptom) {
  const countedStartDates = listCountedCycleStartDates(cycleRounds)
  const recordsBySymptomKey = new Map()
  for (const oneSymptom of symptoms) {
    if (!recordsBySymptomKey.has(oneSymptom.symptomKey)) recordsBySymptomKey.set(oneSymptom.symptomKey, [])
    recordsBySymptomKey.get(oneSymptom.symptomKey).push(oneSymptom)
  }
  return {
    countedCycleCount: countedStartDates.size,
    predictedCycleCount: cycleRounds.filter((oneRound) => countedStartDates.has(oneRound.startDate) && oneRound.isPredicted).length,
    phases: SUMMARIZED_PHASE_TYPES.map((phaseType) => {
      const phasesOfType = cyclePhases.filter(
        (onePhase) => onePhase.type === phaseType && countedStartDates.has(onePhase.cycleStartDate)
      )
      const summaries = [...recordsBySymptomKey.values()]
        .map((symptomRecords) => summarizeOneSymptom(symptomRecords, phasesOfType))
        .sort((leftSummary, rightSummary) => rightSummary.cyclesWithSymptom - leftSummary.cyclesWithSymptom)
      const happensOftenEnough = (oneSummary) => oneSummary.cyclesWithSymptom >= minimumCyclesWithSymptom
      return {
        type: phaseType,
        symptoms: summaries.filter(happensOftenEnough),
        symptomsWithOnlyAverage: summaries.filter((oneSummary) => !happensOftenEnough(oneSummary) && oneSummary.averages.length > 0)
      }
    })
  }
}
