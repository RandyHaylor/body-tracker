// Works out where everything on a graph goes, without drawing it, so the screen
// and a PDF show the same (see renderGraphLayoutAsSvg and
// convertGraphLayoutToPdfCommands).
//   sources:         see listGraphSources; only those on the graph
//   hiddenSeriesIds: Set of seriesIds, 'cycle phases', and '<sourceId> event'
//   colorBySeriesId: also '<sourceId> event' for the shading
//   view:            { startTime, endTime }, the time shown
//   graphMode 'line' | 'scatter', graphTheme 'dark' | 'light',
//   lineCurvature 'high' | 'med' | 'low' | 'none'
// Returns { width, height, plotArea, clipArea: { left, top, right, bottom }, shapes,
//   points: [{ pointX, pointY, seriesName, valueText, time, color }] }.
// Shapes: rectangle, line, curve, circle and text, from back to front. All
// colors are solid. isInPlot: cut off at the edges of the plot; plotArea is
// followed by clipArea, a little wider so a line at the edge is not halved.

import { calculateCurveSegments } from './calculateCurveSegments.js'
import { calculateTemperatureScale } from './calculateTemperatureScale.js'
import { calculateTimeTicks } from './calculateTimeTicks.js'

const THEMES = {
  dark: { background: '#171323', text: '#a0a0a0', grid: '#454250', band: 0.24 },
  light: { background: '#ffffff', text: '#000000', grid: '#a6a6a6', band: 0.2 }
}
// Chart.js's tension for each choice, as in version 1.
const CURVE_STRENGTHS = { high: 0.4, med: 0.3, low: 0.2, none: 0 }
const PHASE_BANDS = {
  menstrual: { bandName: 'Period', color: '#c0504d' },
  follicular: { bandName: 'Follicular', color: '#3f8f80' },
  luteal: { bandName: 'Luteal', color: '#5b6ea8' }
}
const PLOT_HEIGHT = 200
const DATE_LABEL_HEIGHT = 52
const MARK_ROW_HEIGHT = 22
const MARK_HEIGHT = 16
const BAND_NAME_HEIGHT = 17
const FONT_SIZE = 11
const AVERAGE_CHARACTER_WIDTH = 6
const SHADING_SPACING = 10
const SHADING_STRENGTH = 0.55
const DOT_RADIUS = 4
const LINE_WIDTH = 2.5
const MOST_DATE_LABELS = 6
const ONE_DAY = 24 * 60 * 60 * 1000

const readChannels = (hexColor) => [1, 3, 5].map((channelStart) => parseInt(hexColor.slice(channelStart, channelStart + 2), 16))

function blendColors(frontColor, backColor, frontShare) {
  const backChannels = readChannels(backColor)
  return '#' + readChannels(frontColor)
    .map((frontChannel, channelIndex) => Math.round(frontChannel * frontShare + backChannels[channelIndex] * (1 - frontShare)).toString(16).padStart(2, '0'))
    .join('')
}

// A value that lasted while another one was logged, like nausea 3 all along and 7
// at noon. It is a line of its own, or the curve would go back in time.
function checkWhetherOverlapsOther(points, checkedPoint) {
  return checkedPoint.endTime !== null && points.some((onePoint) => onePoint !== checkedPoint
    && onePoint.time <= checkedPoint.endTime && (onePoint.endTime || onePoint.time) >= checkedPoint.time)
}

export function layOutGraph({ sources, hiddenSeriesIds, colorBySeriesId, view, width, graphMode, graphTheme, lineCurvature }) {
  const theme = THEMES[graphTheme]
  const shownSeries = sources.flatMap((oneSource) => oneSource.series).filter((oneSeries) => !hiddenSeriesIds.has(oneSeries.seriesId))
  const levelSeries = shownSeries.filter((oneSeries) => oneSeries.kind === 'level')
  const temperatureSeries = shownSeries.filter((oneSeries) => oneSeries.kind === 'temperature')
  const markSeries = shownSeries.filter((oneSeries) => oneSeries.kind === 'marks')
  const phases = hiddenSeriesIds.has('cycle phases') ? [] : sources.flatMap((oneSource) => oneSource.phases)
  const temperatureScale = temperatureSeries.length > 0
    ? calculateTemperatureScale(temperatureSeries.flatMap((oneSeries) => oneSeries.points.map((onePoint) => onePoint.value)))
    : null
  const temperatureIsOnTheRight = temperatureScale !== null && levelSeries.length > 0
  const longestMarkName = markSeries.reduce((longestLength, oneSeries) => Math.max(longestLength, oneSeries.seriesName.length), 0)

  const plotTop = phases.length > 0 ? BAND_NAME_HEIGHT + 9 : 9
  const plotArea = {
    left: Math.max(temperatureScale && !temperatureIsOnTheRight ? 36 : 24, longestMarkName * AVERAGE_CHARACTER_WIDTH),
    top: plotTop,
    right: width - (temperatureIsOnTheRight ? 40 : 9),
    bottom: plotTop + PLOT_HEIGHT
  }
  const height = plotArea.bottom + markSeries.length * MARK_ROW_HEIGHT + DATE_LABEL_HEIGHT
  const shapes = [{ kind: 'rectangle', left: 0, top: 0, width, height, color: theme.background }]
  const points = []

  const findPositionX = (time) => plotArea.left + (time - view.startTime) / (view.endTime - view.startTime) * (plotArea.right - plotArea.left)
  const keepInPlot = (positionX) => Math.min(Math.max(positionX, plotArea.left), plotArea.right)
  const findPositionY = (value, { lowest, highest }) => plotArea.bottom - (value - lowest) / (highest - lowest) * PLOT_HEIGHT
  const levelScale = { lowest: 0, highest: 10, ticks: Array.from({ length: 11 }, (unusedValue, tickIndex) => tickIndex) }
  function addText(text, positionX, positionY, otherFields) {
    shapes.push({ kind: 'text', text, positionX, positionY, fontSize: FONT_SIZE, color: theme.text, anchor: 'start', ...otherFields })
  }

  for (const { type, startTime, endTime } of phases) {
    const bandLeft = keepInPlot(findPositionX(startTime))
    const bandWidth = keepInPlot(findPositionX(endTime)) - bandLeft
    if (bandWidth <= 0) continue
    const { bandName, color } = PHASE_BANDS[type]
    shapes.push({ kind: 'rectangle', left: bandLeft, top: plotArea.top, width: bandWidth, height: PLOT_HEIGHT, color: blendColors(color, theme.background, theme.band) })
    shapes.push({ kind: 'rectangle', left: bandLeft, top: 4, width: Math.max(bandWidth - 1, 0.5), height: BAND_NAME_HEIGHT, color })
    if (bandName.length * AVERAGE_CHARACTER_WIDTH <= bandWidth) {
      addText(bandName, bandLeft + bandWidth / 2, 16.5, { color: '#ffffff', anchor: 'middle' })
    }
  }

  const leftScale = temperatureScale && !temperatureIsOnTheRight ? temperatureScale : levelScale
  for (const oneTick of leftScale.ticks) {
    const tickY = findPositionY(oneTick, leftScale)
    shapes.push({ kind: 'line', fromX: plotArea.left, fromY: tickY, toX: plotArea.right, toY: tickY, color: theme.grid, lineWidth: 1 })
    addText(String(oneTick), plotArea.left - 6, tickY + 4, { anchor: 'end' })
  }
  if (temperatureIsOnTheRight) {
    for (const oneTick of temperatureScale.ticks) {
      addText(oneTick + '°', plotArea.right + 5, findPositionY(oneTick, temperatureScale) + 4, { color: colorBySeriesId[temperatureSeries[0].seriesId] })
    }
  }
  for (const { time, label } of calculateTimeTicks(view.startTime, view.endTime, MOST_DATE_LABELS)) {
    const tickX = findPositionX(time)
    shapes.push({ kind: 'line', fromX: tickX, fromY: plotArea.top, toX: tickX, toY: plotArea.bottom, color: theme.grid, lineWidth: 1 })
    addText(label, tickX + 4, height - DATE_LABEL_HEIGHT + 8, { anchor: 'end', isTurned: true })
  }

  for (const { sourceId, eventRanges } of sources) {
    const shadingId = sourceId + ' event'
    if (hiddenSeriesIds.has(shadingId)) continue
    for (const { startTime, endTime } of eventRanges) {
      const rangeLeft = keepInPlot(findPositionX(startTime))
      const rangeRight = keepInPlot(findPositionX(endTime))
      for (let lineLeft = rangeLeft - PLOT_HEIGHT; lineLeft < rangeRight; lineLeft += SHADING_SPACING) {
        const fromX = Math.max(lineLeft, rangeLeft)
        const toX = Math.min(lineLeft + PLOT_HEIGHT, rangeRight)
        if (toX <= fromX) continue
        shapes.push({
          kind: 'line', fromX, fromY: plotArea.top + fromX - lineLeft, toX, toY: plotArea.top + toX - lineLeft,
          color: blendColors(colorBySeriesId[shadingId], theme.background, SHADING_STRENGTH), lineWidth: 1.5, isShading: true
        })
      }
    }
  }

  // The first line is on top, as in version 1.
  for (const oneSeries of levelSeries.concat(temperatureSeries).reverse()) {
    const color = colorBySeriesId[oneSeries.seriesId]
    const scale = oneSeries.kind === 'temperature' ? temperatureScale : levelScale
    const listEnds = ({ time, endTime, value, valueText }) => [time, ...(endTime ? [endTime] : [])].map((oneTime) => ({
      pointX: findPositionX(oneTime), pointY: findPositionY(value, scale), seriesName: oneSeries.seriesName, valueText, time: oneTime, color
    }))
    const seriesPoints = oneSeries.points.flatMap(listEnds)
    const pointsBesideCurve = oneSeries.points.filter((onePoint) => (
      graphMode === 'line' ? checkWhetherOverlapsOther(oneSeries.points, onePoint) : onePoint.endTime
    ))
    for (const [firstEnd, lastEnd] of pointsBesideCurve.map(listEnds)) {
      shapes.push({
        kind: 'line', fromX: firstEnd.pointX, fromY: firstEnd.pointY, toX: lastEnd.pointX, toY: lastEnd.pointY, color, lineWidth: LINE_WIDTH, isInPlot: true
      })
    }
    const curvePoints = oneSeries.points.filter((onePoint) => !pointsBesideCurve.includes(onePoint)).flatMap(listEnds)
    if (graphMode === 'line' && curvePoints.length > 1) {
      shapes.push({
        kind: 'curve', startX: curvePoints[0].pointX, startY: curvePoints[0].pointY,
        segments: calculateCurveSegments(curvePoints, CURVE_STRENGTHS[lineCurvature], plotArea), color, lineWidth: LINE_WIDTH, isInPlot: true
      })
    }
    for (const onePoint of seriesPoints) {
      if (onePoint.time < view.startTime || onePoint.time > view.endTime) continue
      shapes.push({ kind: 'circle', centerX: onePoint.pointX, centerY: onePoint.pointY, radius: DOT_RADIUS, color })
      points.push(onePoint)
    }
  }

  markSeries.forEach((oneSeries, rowIndex) => {
    const color = colorBySeriesId[oneSeries.seriesId]
    const rowBottom = plotArea.bottom + (rowIndex + 1) * MARK_ROW_HEIGHT
    addText(oneSeries.seriesName, 0, rowBottom - 4)
    for (const { time, endTime, value, valueText } of oneSeries.points) {
      const dayWidth = findPositionX(view.startTime + ONE_DAY) - plotArea.left
      const markLeft = findPositionX(time) - Math.min(dayWidth, MARK_HEIGHT) / 2
      const markRight = findPositionX(endTime || time) + Math.min(dayWidth, MARK_HEIGHT) / 2
      const shownLeft = keepInPlot(markLeft)
      const shownWidth = keepInPlot(markRight) - shownLeft
      if (shownWidth <= 0) continue
      shapes.push({
        kind: 'rectangle', left: shownLeft, top: rowBottom - MARK_HEIGHT * value, width: Math.max(shownWidth - 1, 1), height: MARK_HEIGHT * value, color, isMark: true
      })
      points.push({ pointX: shownLeft + shownWidth / 2, pointY: rowBottom - MARK_HEIGHT / 2, seriesName: oneSeries.seriesName, valueText, time, color })
    }
  })

  const clipArea = { left: plotArea.left - LINE_WIDTH, top: plotArea.top - LINE_WIDTH, right: plotArea.right + LINE_WIDTH, bottom: plotArea.bottom + LINE_WIDTH }
  return { width, height, plotArea, clipArea, shapes, points }
}
