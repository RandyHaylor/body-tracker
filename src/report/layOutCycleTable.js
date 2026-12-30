// Draws the latest cycles of a report as a table: a row for each, with its first day, its
// length, the days of the period, and the flow of each of these days as a box. Each box
// also has a letter, so it can be read without colors.
//   reportCycles: see listReportCycles
//   columns:      { hasLengths, hasPeriods, hasFlow }, what is in the report
//   cycleWords:   see readCycleWords
// Returns a drawing like layOutGraph, in points for a page (see layOutReportPages).

import { formatDateRangeWithYear } from './formatDateRangeWithYear.js'
import { formatDayCount } from './formatDayCount.js'

const TABLE_WIDTH = 512
const ROW_HEIGHT = 16
const [LENGTH_LEFT, PERIOD_LEFT, FLOW_LEFT, FLOW_WIDTH] = [100, 190, 262, 150]
const LARGEST_BOX = 14
const TEXT_COLOR = '#1b1b22'
const NOTE_COLOR = '#5d6270'
const FLOW_COLORS = { Light: ['#f6d5d3', TEXT_COLOR], Medium: ['#e08f8b', TEXT_COLOR], Heavy: ['#a93430', '#ffffff'] }

export function layOutCycleTable(reportCycles, { hasLengths, hasPeriods, hasFlow }, cycleWords) {
  const shapes = []
  const writeText = (text, positionX, positionY, changes = {}) => shapes.push({ kind: 'text', text, positionX, positionY, fontSize: 9.5, color: TEXT_COLOR, anchor: 'start', ...changes })
  const boxWidth = Math.min(LARGEST_BOX, FLOW_WIDTH / Math.max(...reportCycles.map(({ flowByDay }) => flowByDay.length)))

  const headingStyle = { fontSize: 8, color: NOTE_COLOR }
  writeText('First day', 0, 8, headingStyle)
  if (hasLengths) writeText('Cycle', LENGTH_LEFT, 8, headingStyle)
  if (hasPeriods) writeText(cycleWords.period, PERIOD_LEFT, 8, headingStyle)
  if (hasFlow) writeText(cycleWords.flow + ', day by day', FLOW_LEFT, 8, headingStyle)
  reportCycles.forEach(function drawRow({ startDate, lengthDays, remarks, bleedingDays, bleedingGoesOn, flowByDay }, rowIndex) {
    const rowTop = 13 + rowIndex * ROW_HEIGHT
    const textBottom = rowTop + 11
    shapes.push({ kind: 'line', fromX: 0, fromY: rowTop, toX: TABLE_WIDTH, toY: rowTop, color: '#d9d9e3', lineWidth: 0.5 })
    writeText(formatDateRangeWithYear(startDate, startDate), 0, textBottom)
    if (hasLengths) writeText(lengthDays === null ? 'goes on' : formatDayCount(lengthDays), LENGTH_LEFT, textBottom)
    if (hasPeriods) writeText(bleedingDays === null ? 'not known' : formatDayCount(bleedingDays) + (bleedingGoesOn ? ' so far' : ''), PERIOD_LEFT, textBottom)
    if (hasFlow) {
      flowByDay.forEach(function drawBox(flowLabel, dayIndex) {
        const boxLeft = FLOW_LEFT + dayIndex * boxWidth
        const [boxColor, letterColor] = FLOW_COLORS[flowLabel] || ['#ededf2', TEXT_COLOR]
        shapes.push({ kind: 'rectangle', left: boxLeft, top: rowTop + 2, width: boxWidth - 1, height: ROW_HEIGHT - 4, color: boxColor })
        if (flowLabel && boxWidth >= 8) writeText(flowLabel[0], boxLeft + (boxWidth - 1) / 2, textBottom, { fontSize: 8, color: letterColor, anchor: 'middle' })
      })
    }
    if (hasLengths && remarks.length > 0) writeText(remarks.join(', '), TABLE_WIDTH, textBottom, { fontSize: 7, color: NOTE_COLOR, anchor: 'end' })
  })
  const height = 13 + reportCycles.length * ROW_HEIGHT + 2
  return { width: TABLE_WIDTH, height, clipArea: { left: 0, top: 0, right: TABLE_WIDTH, bottom: height }, shapes }
}
