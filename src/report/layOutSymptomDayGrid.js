// Draws symptoms by the day of the cycle: a row for each symptom, a column for each day.
// The number in a box says in how many of the cycles it was logged on that day; the more,
// the darker. In very long cycles the boxes are too narrow for numbers.
//   gridRows: [{ name, cycleCountByDay, averageValue|null, isPeriod? }]
//   options:  { cycleCount, dayCount }
// Returns a drawing like layOutGraph, in points for a page (see layOutReportPages).

import { measurePdfText } from './measurePdfText.js'

const GRID_WIDTH = 512
const [NAME_WIDTH, AVERAGE_WIDTH] = [112, 34]
const ROW_HEIGHT = 14
const HEADING_HEIGHT = 13
const TEXT_COLOR = '#1b1b22'
const NOTE_COLOR = '#5d6270'
const DARKEST_COLORS = { symptom: [110, 74, 158], period: [169, 52, 48] }
const EMPTY_COLOR = '#f3f3f7'

function mixWithWhite(darkestColor, strength) {
  return '#' + darkestColor.map((oneChannel) => Math.round(255 - (255 - oneChannel) * strength).toString(16).padStart(2, '0')).join('')
}

function shortenToFit(text, fontSize) {
  let shownText = text
  while (measurePdfText(shownText, fontSize) > NAME_WIDTH - 6) shownText = shownText.replace(/…$/, '').slice(0, -1).trimEnd() + '…'
  return shownText
}

export function layOutSymptomDayGrid(gridRows, { cycleCount, dayCount }) {
  const boxWidth = Math.min(14, (GRID_WIDTH - NAME_WIDTH - AVERAGE_WIDTH) / dayCount)
  const shapes = []
  const writeText = (text, positionX, positionY, changes = {}) => shapes.push({ kind: 'text', text, positionX, positionY, fontSize: 9, color: TEXT_COLOR, anchor: 'start', ...changes })
  const findMiddle = (dayIndex) => NAME_WIDTH + (dayIndex + 0.5) * boxWidth

  const headingStyle = { fontSize: 7.5, color: NOTE_COLOR }
  writeText('Day of the cycle', 0, 9, headingStyle)
  for (let dayNumber = 1; dayNumber <= dayCount; dayNumber += dayNumber === 1 ? 4 : 5) writeText(String(dayNumber), findMiddle(dayNumber - 1), 9, { ...headingStyle, anchor: 'middle' })
  if (gridRows.some(({ averageValue }) => typeof averageValue === 'number')) writeText('Average', GRID_WIDTH, 9, { ...headingStyle, anchor: 'end' })
  gridRows.forEach(function drawRow({ name, cycleCountByDay, averageValue, isPeriod }, rowIndex) {
    const rowTop = HEADING_HEIGHT + rowIndex * ROW_HEIGHT
    const textBottom = rowTop + 10
    writeText(shortenToFit(name, 9), 0, textBottom)
    cycleCountByDay.forEach(function drawBox(countOfDay, dayIndex) {
      const strength = countOfDay / cycleCount
      const boxColor = countOfDay === 0 ? EMPTY_COLOR : mixWithWhite(DARKEST_COLORS[isPeriod ? 'period' : 'symptom'], 0.2 + 0.8 * strength)
      shapes.push({ kind: 'rectangle', left: NAME_WIDTH + dayIndex * boxWidth, top: rowTop + 1, width: boxWidth - 0.7, height: ROW_HEIGHT - 2, color: boxColor })
      if (countOfDay > 0 && boxWidth >= 6) writeText(String(countOfDay), findMiddle(dayIndex), textBottom, { fontSize: 7, color: strength > 0.45 ? '#ffffff' : TEXT_COLOR, anchor: 'middle' })
    })
    if (typeof averageValue === 'number') writeText(String(averageValue), GRID_WIDTH, textBottom, { anchor: 'end' })
  })
  const height = HEADING_HEIGHT + gridRows.length * ROW_HEIGHT + 2
  return { width: GRID_WIDTH, height, clipArea: { left: 0, top: 0, right: GRID_WIDTH, bottom: height }, shapes }
}
