// A graph as a report to export (see createReportFile): what is shown on it, in
// the time that is in view.
//   graphState:  { sources, hiddenSeriesIds, colorBySeriesId, view, graphMode,
//                  graphTheme, lineCurvature } (see layOutGraph)
//   contentKind: 'picture', 'data' or 'both' (the picture with the numbers below)

import { layOutGraph } from '../graphs/layOutGraph.js'
import { listShownPhases } from '../graphs/listShownPhases.js'
import { listShownSeries } from '../graphs/listShownSeries.js'
import { formatCalendarDateRange } from '../ui/formatting/formatCalendarDateRange.js'
import { formatDateAndTime } from '../ui/formatting/formatDateAndTime.js'

const PICTURE_WIDTH = 400

const padNumber = (oneNumber) => String(oneNumber).padStart(2, '0')
const formatDate = (moment) => moment.getFullYear() + '-' + padNumber(moment.getMonth() + 1) + '-' + padNumber(moment.getDate())
const formatClock = (moment) => padNumber(moment.getHours()) + ':' + padNumber(moment.getMinutes())
const formatDateTime = (time) => formatDate(new Date(time)) + ' ' + formatClock(new Date(time))
const describeMoment = (time) => formatDateAndTime(new Date(time).toISOString())

export function buildGraphReport(graphState, contentKind) {
  const { sources, hiddenSeriesIds, colorBySeriesId, view } = graphState
  const checkWhetherInView = (startTime, endTime) => (endTime || startTime) >= view.startTime && startTime <= view.endTime
  // Today's end is midnight, which is already tomorrow.
  const lastDate = formatDate(new Date(view.endTime - 1))
  const shownSeries = listShownSeries(sources, hiddenSeriesIds)
    .map((oneSeries) => ({ ...oneSeries, points: oneSeries.points.filter((onePoint) => checkWhetherInView(onePoint.time, onePoint.endTime)) }))
  const shownEvents = sources.filter(({ sourceId, eventRanges }) => eventRanges.length > 0 && !hiddenSeriesIds.has(sourceId + ' event'))
  const buildTimedRow = (startTime, endTime, ...otherCells) => [
    formatDate(new Date(startTime)), formatClock(new Date(startTime)), endTime ? formatDateTime(endTime) : '', ...otherCells
  ]

  const shownPhases = sources.flatMap((oneSource) => listShownPhases([oneSource], hiddenSeriesIds).map((onePhase) => ({ ...onePhase, sourceName: oneSource.sourceName })))
    .filter((onePhase) => checkWhetherInView(onePhase.startTime, onePhase.endTime))
  const phaseRows = shownPhases.map(({ sourceName, bandName, isEstimated, startTime, endTime }) => [
    formatDate(new Date(startTime)), '', formatDate(new Date(endTime - 1)), sourceName, isEstimated ? 'Phase, estimated' : 'Marked days', bandName
  ])
  const eventRows = shownEvents.flatMap(({ sourceName, eventRanges }) => eventRanges
    .filter((oneRange) => checkWhetherInView(oneRange.startTime, oneRange.endTime))
    .map((oneRange) => buildTimedRow(oneRange.startTime, oneRange.endTime, sourceName, 'Event', 'Start to end')))
  const valueRows = shownSeries.flatMap(({ sourceName, seriesName, points }) => points
    .map((onePoint) => buildTimedRow(onePoint.time, onePoint.endTime, sourceName, seriesName, onePoint.valueText)))

  const pictureSection = {
    heading: '',
    graphLayout: layOutGraph({ ...graphState, width: PICTURE_WIDTH }),
    legendItems: shownSeries.map(({ seriesId, fullName }) => ({ itemName: fullName, color: colorBySeriesId[seriesId] }))
      .concat(shownEvents.map(({ sourceId, sourceName }) => ({ itemName: sourceName + ' event', color: colorBySeriesId[sourceId + ' event'] }))),
    rows: []
  }
  const numberSections = shownSeries.filter((oneSeries) => oneSeries.points.length > 0).map(({ fullName, points }) => ({
    heading: fullName,
    rows: points.map((onePoint) => ({
      left: describeMoment(onePoint.time), right: onePoint.valueText + (onePoint.endTime ? ', until ' + describeMoment(onePoint.endTime) : '')
    }))
  }))
  return {
    title: 'Graph',
    introLines: [
      sources.map((oneSource) => oneSource.sourceName).join(', '),
      formatCalendarDateRange(formatDate(new Date(view.startTime)), lastDate) + ', ' + lastDate.slice(0, 4),
      ...(shownPhases.some((onePhase) => onePhase.isEstimated) ? ['Phases are estimated from period dates.'] : [])
    ],
    sections: contentKind === 'data' ? [] : [pictureSection].concat(contentKind === 'both' ? numberSections : []),
    tableHeadings: ['Date', 'Time', 'Until', 'Topic', 'Detail', 'Value'],
    tableRows: phaseRows.concat(eventRows, valueRows)
      .sort((leftRow, rightRow) => (leftRow[0] + leftRow[1]).localeCompare(rightRow[0] + rightRow[1]))
  }
}
