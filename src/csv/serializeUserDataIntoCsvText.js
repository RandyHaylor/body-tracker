// What the user data says, as one CSV table in local time, oldest first: one
// row per detail of a topic entry, and under the name of its cycle one per
// symptom, period, break, and likely ovulation. What the app predicts says
// "Predicted" in Text; what is hidden in settings is not in it. Kept data of a
// removed cycle is in it, without predictions.

import CYCLE_ITEM_DEFINITIONS from '../policy/cycleItems.json' with { type: 'json' }
import { convertIsoTimestampToLocalCalendarDateString } from '../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { listCyclePhases } from '../cycles/listCyclePhases.js'
import { listLikelyOvulationDays } from '../cycles/listLikelyOvulationDays.js'
import { escapeCellValueForCsv } from './escapeCellValueForCsv.js'

const HEADINGS = ['Date', 'Time', 'Until', 'Topic', 'Detail', 'Number', 'Text']

function splitIntoLocalDateAndTime(isoTimestamp) {
  const parsedDate = new Date(isoTimestamp)
  const timeText = String(parsedDate.getHours()).padStart(2, '0') + ':' + String(parsedDate.getMinutes()).padStart(2, '0')
  return [convertIsoTimestampToLocalCalendarDateString(isoTimestamp), timeText]
}

function buildRowsOfTopicEntry(userEntry) {
  const buildRow = (detailName, numberValue, textValue) => (
    [
      ...splitIntoLocalDateAndTime(userEntry.timestamp), userEntry.until ? splitIntoLocalDateAndTime(userEntry.until).join(' ') : '',
      userEntry.topicName, detailName, numberValue, textValue
    ]
  )
  const rows = (userEntry.details || []).map(({ detailName, numericValue, textValue, unit }) => (
    // A text detail is stored with the number 0.
    buildRow(detailName, numericValue === 0 && textValue ? '' : numericValue, unit ? '°' + unit : textValue)
  ))
  if (userEntry.durationState === 'start' || userEntry.durationState === 'end') {
    rows.unshift(buildRow('Start or end', '', userEntry.durationState))
  }
  return rows.length > 0 ? rows : [buildRow('', '', '')]
}

function buildRowOfCycleEntry(cycleEntry, userCycles) {
  const { label, choices, isNumeric } = CYCLE_ITEM_DEFINITIONS[cycleEntry.item] || { label: cycleEntry.item, choices: [] }
  const matchingChoice = choices.find(([choiceValue]) => choiceValue === cycleEntry.value)
  const matchingCycle = userCycles.find((oneCycle) => oneCycle.id === cycleEntry.cycleId)
  const valueText = matchingChoice ? matchingChoice[1] : cycleEntry.value
  return [
    ...splitIntoLocalDateAndTime(cycleEntry.when),
    cycleEntry.until ? splitIntoLocalDateAndTime(cycleEntry.until).join(' ') : '',
    matchingCycle ? matchingCycle.name : '',
    label,
    isNumeric ? cycleEntry.value : '',
    isNumeric ? '' : valueText
  ]
}

function buildRowsOfCycle(cycle, cycleEntries, todayDate) {
  const cyclePhases = listCyclePhases(cycleEntries, cycle, todayDate)
  const buildRow = ({ startDate, endDate }, detailName, textValue) => [startDate, '', endDate, cycle.name, detailName, '', textValue]
  const describePeriod = ({ cycleStartIsPredicted, endIsEstimated }) => {
    if (cycleStartIsPredicted) return 'Predicted'
    return endIsEstimated ? 'Last day is an estimate' : ''
  }
  return [
    ...cyclePhases.filter((onePhase) => onePhase.type === 'menstrual').map((onePhase) => buildRow(onePhase, 'Period', describePeriod(onePhase))),
    ...(cycle.breaks || []).map((oneBreak) => buildRow(oneBreak, 'Not having periods', '')),
    ...listLikelyOvulationDays(cyclePhases, cycle).map((oneSpan) => buildRow(oneSpan, 'Likely ovulation', 'Predicted'))
  ]
}

export function serializeUserDataIntoCsvText({ userEntries = [], userCycles = [], removedCycles = [], cycleEntries = [] }, todayDate) {
  const cycles = userCycles.concat(removedCycles.map((oneCycle) => ({ ...oneCycle, predictionsAreShown: false })))
  const rows = userEntries.flatMap(buildRowsOfTopicEntry)
    .concat(cycleEntries.map((oneEntry) => buildRowOfCycleEntry(oneEntry, cycles)))
    .concat(cycles.flatMap((oneCycle) => buildRowsOfCycle(oneCycle, cycleEntries, todayDate)))
    // By date, then time; whole days come before the times of that day.
    .sort((leftRow, rightRow) => (leftRow[0] + leftRow[1]).localeCompare(rightRow[0] + rightRow[1]))
  return [HEADINGS].concat(rows)
    .map((oneRow) => oneRow.map((oneCell) => escapeCellValueForCsv(String(oneCell ?? ''))).join(','))
    .join('\r\n')
}
