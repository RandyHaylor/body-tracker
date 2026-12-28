// What the user data says, as one CSV table in local time, oldest first: one
// row for a topic entry with a time range, one per detail of an entry with its
// own time, and under the name of its cycle one per
// symptom, period, break, and ovulation. What the app predicts says
// "Estimated" in Text; what is hidden in settings is not in it. Kept data of a
// removed cycle is in it, without predictions.

import CYCLE_ITEM_DEFINITIONS from '../policy/cycleItems.json' with { type: 'json' }
import { convertIsoTimestampToLocalCalendarDateString } from '../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { listCyclePhases } from '../cycles/listCyclePhases.js'
import { listLikelyOvulationDays } from '../cycles/listLikelyOvulationDays.js'
import { readTopicEntryTimes } from '../topics/readTopicEntryTimes.js'
import { escapeCellValueForCsv } from './escapeCellValueForCsv.js'

const HEADINGS = ['Date', 'Time', 'Until', 'Topic', 'Detail', 'Number', 'Text']

function splitIntoLocalDateAndTime(isoTimestamp) {
  const parsedDate = new Date(isoTimestamp)
  const timeText = String(parsedDate.getHours()).padStart(2, '0') + ':' + String(parsedDate.getMinutes()).padStart(2, '0')
  return [convertIsoTimestampToLocalCalendarDateString(isoTimestamp), timeText]
}

function buildRowsOfTopicEntry(userEntry, currentTime) {
  const { startedAt, endedAt, isOpen, endIsAutomatic, details } = readTopicEntryTimes(userEntry, currentTime)
  const buildRow = (rowStart, rowEnd, detailName, numberValue, textValue) => (
    [...splitIntoLocalDateAndTime(rowStart), rowEnd ? splitIntoLocalDateAndTime(rowEnd).join(' ') : '', userEntry.topicName, detailName, numberValue, textValue]
  )
  // While the entry is open, what goes on with it has no end either.
  const readEnd = (rowEnd) => (isOpen && rowEnd === endedAt ? null : rowEnd)
  const rows = details.map((oneDetail) => buildRow(
    oneDetail.startedAt, readEnd(oneDetail.endedAt), oneDetail.detailName, oneDetail.numericValue,
    [oneDetail.unit && '°' + oneDetail.unit, oneDetail.textValue].filter(Boolean).join(' ')
  ))
  const describeEnd = () => (isOpen ? 'No end yet' : endIsAutomatic ? 'Ended automatically' : '')
  if (endedAt !== null || rows.length === 0) rows.unshift(buildRow(startedAt, readEnd(endedAt), '', '', describeEnd()))
  return rows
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
    isNumeric ? '' : valueText + (cycleEntry.isNotPartOfPeriod ? ', not part of a period' : '')
  ]
}

function buildRowsOfCycle(cycle, cycleEntries, todayDate) {
  const cyclePhases = listCyclePhases(cycleEntries, cycle, todayDate)
  const buildRow = ({ startDate, endDate }, detailName, textValue) => [startDate, '', endDate, cycle.name, detailName, '', textValue]
  const describePeriod = ({ cycleStartIsPredicted, endIsEstimated }) => {
    if (cycleStartIsPredicted) return 'Estimated'
    return endIsEstimated ? 'Last day is an estimate' : ''
  }
  return [
    ...cyclePhases.filter((onePhase) => onePhase.type === 'menstrual').map((onePhase) => buildRow(onePhase, 'Period', describePeriod(onePhase))),
    ...(cycle.breaks || []).map((oneBreak) => buildRow(oneBreak, 'Not having periods', '')),
    ...listLikelyOvulationDays(cyclePhases, cycle).map((oneSpan) => buildRow(oneSpan, 'Ovulation', 'Estimated'))
  ]
}

export function serializeUserDataIntoCsvText({ userEntries = [], userCycles = [], removedCycles = [], cycleEntries = [] }, todayDate, currentTime) {
  const cycles = userCycles.concat(removedCycles.map((oneCycle) => ({ ...oneCycle, predictionsAreShown: false })))
  const rows = userEntries.flatMap((oneEntry) => buildRowsOfTopicEntry(oneEntry, currentTime))
    .concat(cycleEntries.map((oneEntry) => buildRowOfCycleEntry(oneEntry, cycles)))
    .concat(cycles.flatMap((oneCycle) => buildRowsOfCycle(oneCycle, cycleEntries, todayDate)))
    // By date, then time; whole days come before the times of that day.
    .sort((leftRow, rightRow) => (leftRow[0] + leftRow[1]).localeCompare(rightRow[0] + rightRow[1]))
  return [HEADINGS].concat(rows)
    .map((oneRow) => oneRow.map((oneCell) => escapeCellValueForCsv(String(oneCell ?? ''))).join(','))
    .join('\r\n')
}
