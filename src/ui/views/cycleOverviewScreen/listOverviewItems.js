// Everything the cycle overview can list, in time order: the cycle's own
// symptoms, and general entries from the user's topics. Each item knows the
// dates it covers and how to open itself.
//   { firstDate, lastDate, titleText, timeText, openItem(shownDate),
//     reportText (the value alone, with every detail),
//     symptomKey, symptomName, numericValue|null, choiceLabel|null, isAbsent }
// The last line is for summarizeSymptomsByPhase. isAbsent: logged as not there
// ("None", "No" or 0).

import CYCLE_ITEM_DEFINITIONS from '../../../policy/cycleItems.json' with { type: 'json' }
import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { formatCalendarDateRange } from '../../formatting/formatCalendarDateRange.js'
import { formatDateAndTime } from '../../formatting/formatDateAndTime.js'

function describeReading(cycleEntry) {
  const itemDefinition = CYCLE_ITEM_DEFINITIONS[cycleEntry.item] || { label: cycleEntry.item, choices: [] }
  if (itemDefinition.isTemperature) {
    // A measurement, not something that happened: never counted as a symptom.
    return {
      titleText: itemDefinition.label + ' · ' + cycleEntry.value + ' °' + cycleEntry.unit, reportText: cycleEntry.value + ' °' + cycleEntry.unit, symptomKey: 'cycle ' + cycleEntry.item,
      symptomName: itemDefinition.label, numericValue: null, choiceLabel: null, isAbsent: true
    }
  }
  const matchingChoice = itemDefinition.choices.find(([choiceValue]) => choiceValue === cycleEntry.value)
  const valueText = matchingChoice ? matchingChoice[1] : cycleEntry.value
  // Yes/No says nothing beyond "it happened".
  const hasSeveralChoices = itemDefinition.choices.length > 2
  return {
    titleText: itemDefinition.label + ' · ' + valueText,
    reportText: valueText,
    symptomKey: 'cycle ' + cycleEntry.item,
    symptomName: itemDefinition.label,
    numericValue: itemDefinition.isNumeric ? Number(cycleEntry.value) : null,
    choiceLabel: !itemDefinition.isNumeric && hasSeveralChoices ? valueText : null,
    isAbsent: cycleEntry.value === itemDefinition.absentValue
  }
}

function describeEveryDetail(userEntry) {
  const detailTexts = (userEntry.details || []).flatMap(({ detailName, numericValue, textValue }) => [
    ...(typeof numericValue === 'number' && !(numericValue === 0 && textValue) ? [detailName + ' ' + numericValue] : []),
    ...(textValue ? [detailName + ': ' + textValue] : [])
  ])
  return detailTexts.join(' · ') || 'Yes'
}

function describeGeneralEntry(userEntry) {
  const firstNumericDetail = (userEntry.details || []).find((oneDetail) => typeof oneDetail.numericValue === 'number')
  const numericValue = firstNumericDetail ? firstNumericDetail.numericValue : null
  return {
    titleText: userEntry.topicName + (numericValue === null ? '' : ' · ' + numericValue),
    reportText: describeEveryDetail(userEntry),
    symptomKey: 'topic ' + userEntry.topicName,
    symptomName: userEntry.topicName,
    numericValue,
    choiceLabel: null,
    isAbsent: numericValue === 0
  }
}

function buildItem(startedAt, endedAt, describedSymptom, openItem) {
  const firstDate = convertIsoTimestampToLocalCalendarDateString(startedAt)
  const lastDate = endedAt ? convertIsoTimestampToLocalCalendarDateString(endedAt) : firstDate
  return {
    ...describedSymptom, startedAt, firstDate, lastDate, openItem,
    timeText: endedAt ? formatCalendarDateRange(firstDate, lastDate) : formatDateAndTime(startedAt)
  }
}

export function listOverviewItems(cycle, cycleEntries, userEntries, eventCallbacks) {
  const cycleItems = cycleEntries
    .filter((oneEntry) => oneEntry.cycleId === cycle.id)
    .map((oneEntry) => buildItem(oneEntry.when, oneEntry.until, describeReading(oneEntry),
      (shownDate) => eventCallbacks.onReadingRequested(oneEntry, shownDate)))
  const generalItems = userEntries
    .filter((oneEntry) => oneEntry.timestamp)
    .map((oneEntry) => buildItem(oneEntry.timestamp, null, describeGeneralEntry(oneEntry),
      (shownDate) => eventCallbacks.onGeneralEntryRequested(oneEntry, shownDate)))
  return cycleItems.concat(generalItems)
    .sort((leftItem, rightItem) => new Date(leftItem.startedAt) - new Date(rightItem.startedAt))
}
