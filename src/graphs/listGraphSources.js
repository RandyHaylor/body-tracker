// Everything that can be put on a graph: each topic that has numbers, by name,
// then the cycle.
//   [{ sourceId, sourceName,
//      series: [{ seriesId, seriesName, kind, points: [{ time, endTime|null, value, valueText }] }],
//      eventRanges (see listEventRanges), phases: [{ type, startTime, endTime }] }]
// Times are in milliseconds. kind:
//   'level':       0 to 10, a line
//   'temperature': a line with a scale of its own
//   'marks':       something without a number, like flow. value is how much of
//                  the most there can be, 0 to 1. What was logged as not there
//                  is left out.

import CYCLE_ITEM_DEFINITIONS from '../policy/cycleItems.json' with { type: 'json' }
import { convertTemperature } from '../temperature/convertTemperature.js'
import { formatTemperature } from '../temperature/formatTemperature.js'
import { listEventRanges } from './listEventRanges.js'

const readTime = (isoTimestamp) => new Date(isoTimestamp).getTime()
const sortByTime = (points) => points.sort((leftPoint, rightPoint) => leftPoint.time - rightPoint.time)

// The first moment of a calendar date, dayCount days later, in local time.
function readStartOfDay(calendarDate, dayCount) {
  const [yearNumber, monthNumber, dayNumber] = calendarDate.split('-').map(Number)
  return new Date(yearNumber, monthNumber - 1, dayNumber + dayCount).getTime()
}

function buildTopicSource(topicName, topicEntries, temperatureUnit) {
  const sourceId = 'topic ' + topicName
  const detailNames = [...new Set(topicEntries.flatMap((oneEntry) => (oneEntry.details || [])
    .filter((oneDetail) => typeof oneDetail.numericValue === 'number' && oneDetail.numericValue !== 0)
    .map((oneDetail) => oneDetail.detailName)))].sort()
  return {
    sourceId,
    sourceName: topicName,
    series: detailNames.map((detailName) => {
      const recordedDetails = topicEntries.flatMap((oneEntry) => (oneEntry.details || [])
        .filter((oneDetail) => oneDetail.detailName === detailName)
        .map((oneDetail) => ({
          ...oneDetail, time: readTime(oneEntry.timestamp), endTime: oneEntry.until ? readTime(oneEntry.until) : null
        })))
      const isTemperature = recordedDetails.some((oneDetail) => oneDetail.unit)
      return {
        seriesId: sourceId + ' ' + detailName,
        seriesName: detailName,
        kind: isTemperature ? 'temperature' : 'level',
        points: sortByTime(recordedDetails.map(({ time, endTime, numericValue, unit }) => ({
          time, endTime,
          value: unit ? convertTemperature(numericValue, unit, temperatureUnit) : numericValue,
          valueText: unit ? formatTemperature(numericValue, unit, temperatureUnit) : String(numericValue)
        })))
      }
    }),
    eventRanges: listEventRanges(topicEntries),
    phases: []
  }
}

function buildCycleSource(cycle, cyclePhases, cycleEntries, todayDate) {
  const ownEntries = cycleEntries.filter((oneEntry) => oneEntry.cycleId === cycle.id)
  const series = Object.entries(CYCLE_ITEM_DEFINITIONS).map(([itemName, { label, choices, isNumeric, absentValue }]) => {
    const shownChoices = choices.filter(([choiceValue]) => choiceValue !== absentValue)
    return {
      seriesId: 'cycle ' + itemName,
      seriesName: label,
      kind: isNumeric ? 'level' : 'marks',
      points: sortByTime(ownEntries
        .filter((oneEntry) => oneEntry.item === itemName && (isNumeric || oneEntry.value !== absentValue))
        .map((oneEntry) => {
          const choiceIndex = shownChoices.findIndex(([choiceValue]) => choiceValue === oneEntry.value)
          return {
            time: readTime(oneEntry.when),
            endTime: oneEntry.until ? readTime(oneEntry.until) : null,
            value: isNumeric ? Number(oneEntry.value) : (choiceIndex + 1) / shownChoices.length,
            valueText: choiceIndex === -1 ? oneEntry.value : shownChoices[choiceIndex][1]
          }
        }))
    }
  })
  const endOfToday = readStartOfDay(todayDate, 1)
  return {
    sourceId: 'cycle',
    sourceName: 'Cycle',
    series: series.filter((oneSeries) => oneSeries.points.length > 0),
    eventRanges: [],
    phases: cyclePhases
      .filter((onePhase) => onePhase.type !== 'unknown' && onePhase.state !== 'future')
      .map(({ type, startDate, endDate }) => ({
        type, startTime: readStartOfDay(startDate, 0), endTime: endDate ? Math.min(readStartOfDay(endDate, 1), endOfToday) : endOfToday
      }))
  }
}

export function listGraphSources({ userEntries, cycle, cyclePhases, cycleEntries, temperatureUnit, todayDate }) {
  const entriesByTopic = new Map()
  for (const oneEntry of userEntries) {
    entriesByTopic.set(oneEntry.topicName, (entriesByTopic.get(oneEntry.topicName) || []).concat([oneEntry]))
  }
  return [...entriesByTopic.keys()].sort()
    .map((topicName) => buildTopicSource(topicName, entriesByTopic.get(topicName), temperatureUnit))
    .concat(cycle ? [buildCycleSource(cycle, cyclePhases, cycleEntries, todayDate)] : [])
    .filter((oneSource) => oneSource.series.length > 0 || oneSource.phases.length > 0)
}
