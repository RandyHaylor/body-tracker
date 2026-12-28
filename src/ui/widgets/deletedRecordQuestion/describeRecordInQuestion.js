// What a merge question shows of a record, so that the person recognizes it:
// all of it, with full month names, and the year if it is not this year.
//   kind: 'entry' | 'topic' | 'cycleSymptom' | 'notHavingPeriods' | 'period' | 'break'
//         ('break': "I did not have a period")
// Returns { nameText, timeText, valueTexts }. nameText and timeText are empty for
// a kind that has none.

import CYCLE_ITEM_DEFINITIONS from '../../../policy/cycleItems.json' with { type: 'json' }
import notHavingPeriods from '../../../policy/notHavingPeriods.json' with { type: 'json' }
import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { formatTemperature } from '../../../temperature/formatTemperature.js'
import { readTopicEntryTimes } from '../../../topics/readTopicEntryTimes.js'
import { describeMissingEnd } from '../../formatting/describeMissingEnd.js'
import { formatClockTime } from '../../formatting/formatClockTime.js'
import { formatMonthAndYear } from '../../formatting/formatMonthAndYear.js'

const NO_PERIOD_TEXT = 'I did not have a period'

const readYear = (calendarDate) => calendarDate.slice(0, 4)
const readThisYear = () => String(new Date().getFullYear())

// '2026-09-03' -> 'September 3'
const formatDay = (calendarDate) => formatMonthAndYear(calendarDate).split(' ')[0] + ' ' + Number(calendarDate.slice(8))
const formatDayAndYear = (calendarDate) => formatDay(calendarDate) + (readYear(calendarDate) === readThisYear() ? '' : ', ' + readYear(calendarDate))

function formatDays(firstDate, lastDate) {
  if (!lastDate || lastDate === firstDate) return formatDayAndYear(firstDate)
  if (readYear(firstDate) !== readYear(lastDate)) return formatDay(firstDate) + ', ' + readYear(firstDate) + ' – ' + formatDay(lastDate) + ', ' + readYear(lastDate)
  const isInOneMonth = firstDate.slice(0, 7) === lastDate.slice(0, 7)
  const lastDayText = formatDayAndYear(lastDate)
  return formatDay(firstDate) + ' – ' + (isInOneMonth ? lastDayText.slice(lastDayText.indexOf(' ') + 1) : lastDayText)
}

const readDay = (timestamp) => convertIsoTimestampToLocalCalendarDateString(timestamp)
const formatMoment = (timestamp) => formatDayAndYear(readDay(timestamp)) + ', ' + formatClockTime(timestamp)

function formatTimes({ startedAt, endedAt, isOpen, endIsAutomatic }) {
  if (isOpen) return formatMoment(startedAt) + describeMissingEnd()
  if (!endedAt) return formatMoment(startedAt)
  const formatEnd = readDay(startedAt) === readDay(endedAt) ? formatClockTime : formatMoment
  return formatMoment(startedAt) + ' – ' + formatEnd(endedAt) + (endIsAutomatic ? ' (ended automatically)' : '')
}

function describeDetailTime({ timing, startedAt, endedAt, until }, entryTimes) {
  if (timing !== 'time' && timing !== 'range') return ''
  const isWithinOneDay = [entryTimes.endedAt, startedAt, endedAt].every((oneTime) => !oneTime || readDay(oneTime) === readDay(entryTimes.startedAt))
  const formatTime = isWithinOneDay ? formatClockTime : formatMoment
  if (timing === 'time') return ' (' + formatTime(startedAt) + ')'
  return ' (' + formatTime(startedAt) + (entryTimes.isOpen && until === null ? describeMissingEnd() : ' – ' + formatTime(endedAt)) + ')'
}

function describeDetail(oneDetail, topicName, entryTimes, temperatureUnit) {
  const { detailName, numericValue, textValue, unit } = oneDetail
  // The name is left out if it only repeats the topic's.
  const isNamed = detailName !== topicName
  const timeText = describeDetailTime(oneDetail, entryTimes)
  if (typeof numericValue !== 'number') return (isNamed ? detailName + (textValue ? ': ' : '') : '') + (textValue || '') + timeText
  const numberText = unit ? formatTemperature(numericValue, unit, temperatureUnit) : String(numericValue)
  return (isNamed ? detailName + ' ' : '') + numberText + (textValue ? ', ' + textValue : '') + timeText
}

function describeTopicEntry(userEntry, temperatureUnit) {
  const entryTimes = readTopicEntryTimes(userEntry)
  return {
    nameText: userEntry.topicName,
    timeText: formatTimes(entryTimes),
    valueTexts: entryTimes.details.map((oneDetail) => describeDetail(oneDetail, userEntry.topicName, entryTimes, temperatureUnit)).filter(Boolean)
  }
}

function describeNotHavingPeriods({ when, until }) {
  return { nameText: notHavingPeriods.label, timeText: formatTimes({ startedAt: when, endedAt: until, isOpen: !until }), valueTexts: [] }
}

function describeCycleSymptom({ item, value, when, until, isNotPartOfPeriod }) {
  const { label, choices } = CYCLE_ITEM_DEFINITIONS[item] || { label: item, choices: [] }
  const matchingChoice = choices.find(([choiceValue]) => choiceValue === value)
  const valueText = matchingChoice ? matchingChoice[1] : String(value)
  return {
    nameText: label,
    timeText: formatTimes({ startedAt: when, endedAt: until }),
    valueTexts: [valueText + (isNotPartOfPeriod ? ', not part of a period' : '')]
  }
}

export function describeRecordInQuestion(kind, record, temperatureUnit) {
  if (kind === 'entry') return describeTopicEntry(record, temperatureUnit)
  if (kind === 'cycleSymptom') return describeCycleSymptom(record)
  if (kind === 'notHavingPeriods') return describeNotHavingPeriods(record)
  if (kind === 'topic') return { nameText: record.name, timeText: '', valueTexts: [] }
  if (kind === 'period') return { nameText: '', timeText: formatDays(record.startDate, record.endDate), valueTexts: [] }
  // It is stored up to the first day of the next period.
  const lastDate = record.endDate && addCalendarDaysToDateString(record.endDate, -1)
  return { nameText: NO_PERIOD_TEXT, timeText: formatDays(record.startDate, lastDate), valueTexts: [] }
}
