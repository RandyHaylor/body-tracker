// Everything the cycle overview and the reports can list, in time order: the
// cycle's own symptoms, and entries from the user's topics. Each item knows the
// dates it covers and how to open itself.
//   { sourceType 'cycle' | 'topic', startedAt, endedAt|null, isOpen (still going on),
//     endIsAutomatic (it ended by itself, see readTopicEntryTimes),
//     firstDate, lastDate, titleText, timeText, openItem(shownDate),
//     reportText (the value alone, with every detail and its own time),
//     storedEntry, isWholeDay (a marked day, without a time), symptomKey, symptomName, numericValue|null, choiceLabel|null, isAbsent,
//     measurements: [{ name, numericValue, firstDate, lastDate }] }
// From symptomKey on it is for counting by phase. isAbsent: logged as not there
// ("None", "No", or a moment where everything is 0), or only a temperature or a note:
// not something that happened, so never counted as a symptom.
// measurements: every number with its own dates, but no temperatures; those are
// in listTemperatureReadings.

import CYCLE_ITEM_DEFINITIONS from '../../../policy/cycleItems.json' with { type: 'json' }
import notHavingPeriods from '../../../policy/notHavingPeriods.json' with { type: 'json' }
import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { readCycleWords } from '../../../cycles/readCycleWords.js'
import { formatTemperature } from '../../../temperature/formatTemperature.js'
import { readTopicEntryTimes } from '../../../topics/readTopicEntryTimes.js'
import { describeMissingEnd } from '../../formatting/describeMissingEnd.js'
import { describeNumbersOfDetails } from '../../formatting/describeNumbersOfDetails.js'
import { formatCalendarDateRange } from '../../formatting/formatCalendarDateRange.js'
import { formatClockTime } from '../../formatting/formatClockTime.js'
import { formatDateAndTime } from '../../formatting/formatDateAndTime.js'

function readDates({ startedAt, endedAt }) {
  const firstDate = convertIsoTimestampToLocalCalendarDateString(startedAt)
  return { firstDate, lastDate: endedAt ? convertIsoTimestampToLocalCalendarDateString(endedAt) : firstDate }
}

// Not a symptom, so never counted as one.
function describeNotHavingPeriods({ item, when, until }, currentTime, cycleWords) {
  return {
    sourceType: 'cycle',
    startedAt: when, endedAt: until || currentTime, isOpen: !until, endIsAutomatic: false,
    titleText: cycleWords.notHavingPeriods, reportText: cycleWords.notHavingPeriods,
    symptomKey: 'cycle ' + item, symptomName: cycleWords.notHavingPeriods,
    numericValue: null, choiceLabel: null, isAbsent: true, measurements: []
  }
}

function describeReading(cycleEntry, cycleWords) {
  const itemDefinition = CYCLE_ITEM_DEFINITIONS[cycleEntry.item] || { label: cycleEntry.item, choices: [] }
  const matchingChoice = itemDefinition.choices.find(([choiceValue]) => choiceValue === cycleEntry.value)
  const valueText = matchingChoice ? matchingChoice[1] : cycleEntry.value
  const itemLabel = cycleWords[cycleEntry.item] || itemDefinition.label
  const noteText = cycleEntry.note || ''
  // Yes/No says nothing beyond "it happened".
  const hasSeveralChoices = itemDefinition.choices.length > 2
  const numericValue = itemDefinition.isNumeric ? Number(cycleEntry.value) : null
  const readingTimes = { startedAt: cycleEntry.when, endedAt: cycleEntry.until || null }
  return {
    sourceType: 'cycle',
    ...readingTimes,
    isOpen: false,
    endIsAutomatic: false,
    isWholeDay: cycleEntry.timing === 'day',
    titleText: itemDefinition.isOnlyText ? itemLabel + ': ' + noteText : [itemLabel + (valueText ? ' · ' + valueText : ''), noteText].filter(Boolean).join(' — '),
    reportText: [valueText, noteText].filter(Boolean).join(' — '),
    symptomKey: 'cycle ' + cycleEntry.item,
    symptomName: itemLabel,
    numericValue,
    choiceLabel: !itemDefinition.isNumeric && hasSeveralChoices ? valueText : null,
    isAbsent: Boolean(itemDefinition.isOnlyText) || cycleEntry.value === itemDefinition.absentValue,
    measurements: numericValue === null ? [] : [{ name: itemLabel, numericValue, ...readDates(readingTimes) }]
  }
}

const checkWhetherHasNumber = ({ numericValue }) => typeof numericValue === 'number'

// The name is left out if it only repeats the topic's.
const addDetailName = (detailName, topicName, separator, valueText) => (detailName === topicName ? valueText : detailName + separator + valueText)

function describeNumber({ numericValue, unit }, temperatureUnit) {
  return unit ? formatTemperature(numericValue, unit, temperatureUnit) : String(numericValue)
}

function describeDetailTime({ timing, startedAt, endedAt, until }, entryTimes) {
  if (timing !== 'time' && timing !== 'range') return ''
  const entryDates = readDates(entryTimes)
  const formatStart = entryDates.firstDate === entryDates.lastDate ? formatClockTime : formatDateAndTime
  if (timing === 'time') return ' (' + formatStart(startedAt) + ')'
  const detailDates = readDates({ startedAt, endedAt })
  const formatEnd = detailDates.firstDate === detailDates.lastDate ? formatClockTime : formatDateAndTime
  return ' (' + formatStart(startedAt) + (entryTimes.isOpen && until === null ? describeMissingEnd() : ' – ' + formatEnd(endedAt)) + ')'
}

function describeEveryDetail(topicName, entryTimes, temperatureUnit) {
  return entryTimes.details.map(function describeOneDetail(oneDetail) {
    const { detailName, textValue } = oneDetail
    const valueText = checkWhetherHasNumber(oneDetail)
      ? addDetailName(detailName, topicName, ' ', describeNumber(oneDetail, temperatureUnit)) + (textValue ? ', ' + textValue : '')
      : addDetailName(detailName, topicName, ': ', textValue || '')
    return valueText + describeDetailTime(oneDetail, entryTimes)
  }).join(' · ') || 'Yes'
}

function calculateAverageOfFirstName(measurements) {
  if (measurements.length === 0) return null
  const sameNamed = measurements.filter((oneMeasurement) => oneMeasurement.name === measurements[0].name)
  return sameNamed.reduce((runningSum, { numericValue }) => runningSum + numericValue, 0) / sameNamed.length
}

function describeTopicEntry(userEntry, temperatureUnit, currentTime) {
  const { topicId, topicName } = userEntry
  const readTimes = readTopicEntryTimes(userEntry, currentTime)
  const details = [...readTimes.details].sort((leftDetail, rightDetail) => new Date(leftDetail.startedAt) - new Date(rightDetail.startedAt))
  const entryTimes = { ...readTimes, details }
  const { startedAt, endedAt, isOpen, endIsAutomatic } = entryTimes
  const temperatures = details.filter((oneDetail) => oneDetail.unit)
  const measurements = details
    .filter((oneDetail) => checkWhetherHasNumber(oneDetail) && !oneDetail.unit)
    .map((oneDetail) => ({ name: oneDetail.detailName, numericValue: oneDetail.numericValue, ...readDates(oneDetail) }))
  const isOnlyTemperature = temperatures.length > 0 && temperatures.length === details.length
  const isOnlyZero = endedAt === null && measurements.length > 0 && measurements.every((oneMeasurement) => oneMeasurement.numericValue === 0)
    && temperatures.length === 0 && !details.some((oneDetail) => oneDetail.textValue)
  return {
    sourceType: 'topic',
    startedAt, endedAt, isOpen, endIsAutomatic,
    titleText: [topicName, describeNumbersOfDetails(topicName, details, temperatureUnit)].filter(Boolean).join(' · '),
    reportText: describeEveryDetail(topicName, entryTimes, temperatureUnit),
    symptomKey: 'topic ' + topicId,
    symptomName: topicName,
    numericValue: calculateAverageOfFirstName(measurements),
    choiceLabel: null,
    isAbsent: isOnlyTemperature || isOnlyZero,
    measurements
  }
}

function describeTime({ startedAt, endedAt, isOpen, endIsAutomatic }, { firstDate, lastDate }) {
  if (isOpen) return formatDateAndTime(startedAt) + describeMissingEnd()
  if (!endedAt) return formatDateAndTime(startedAt)
  return (firstDate === lastDate
    ? formatDateAndTime(startedAt) + ' – ' + formatClockTime(endedAt)
    : formatCalendarDateRange(firstDate, lastDate)) + (endIsAutomatic ? ' (ended automatically)' : '')
}

// "Not having periods" that ends as a day begins does not cover that day.
const readMomentBefore = (isoTimestamp) => new Date(new Date(isoTimestamp).getTime() - 1).toISOString()

function buildItem(storedEntry, describedEntry, openItem) {
  const coversItsEnd = storedEntry.item !== notHavingPeriods.item
  const coveredDates = readDates(coversItsEnd ? describedEntry : { ...describedEntry, endedAt: readMomentBefore(describedEntry.endedAt) })
  return { storedEntry, ...describedEntry, ...coveredDates, timeText: describeTime(describedEntry, coveredDates), openItem }
}

// cycle: null for someone who does not track one.
export function listOverviewItems(cycle, cycleEntries, userEntries, temperatureUnit, eventCallbacks, currentTime = new Date().toISOString(), cycleWords = readCycleWords(cycle)) {
  const cycleItems = cycleEntries
    .filter((oneEntry) => cycle && oneEntry.cycleId === cycle.id)
    .map((oneEntry) => buildItem(oneEntry, oneEntry.item === notHavingPeriods.item ? describeNotHavingPeriods(oneEntry, currentTime, cycleWords) : describeReading(oneEntry, cycleWords),
      (shownDate) => eventCallbacks.onReadingRequested(oneEntry, shownDate)))
  const topicItems = userEntries
    .filter((oneEntry) => oneEntry.timestamp)
    .map((oneEntry) => buildItem(oneEntry, describeTopicEntry(oneEntry, temperatureUnit, currentTime),
      (shownDate) => eventCallbacks.onGeneralEntryRequested(oneEntry, shownDate)))
  return cycleItems.concat(topicItems)
    .sort((leftItem, rightItem) => new Date(leftItem.startedAt) - new Date(rightItem.startedAt))
}
