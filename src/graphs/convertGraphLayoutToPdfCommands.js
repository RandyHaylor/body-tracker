// Draws a laid-out graph (see layOutGraph) on a PDF page. PDF pages count from
// the bottom up. pagePlace: { left, top, scale }, in points. Returns commands.

import { encodePdfText } from '../report/encodePdfText.js'
import { measurePdfText } from '../report/measurePdfText.js'

// Four curves that make a circle.
const CIRCLE_CONTROL = 0.5523

const formatNumber = (oneNumber) => String(Math.round(oneNumber * 100) / 100)
const formatColor = (hexColor) => [1, 3, 5]
  .map((channelStart) => formatNumber(parseInt(hexColor.slice(channelStart, channelStart + 2), 16) / 255)).join(' ')

export function convertGraphLayoutToPdfCommands({ clipArea, shapes }, pagePlace) {
  const placeX = (positionX) => pagePlace.left + positionX * pagePlace.scale
  const placeY = (positionY) => pagePlace.top - positionY * pagePlace.scale
  const place = (positionX, positionY) => formatNumber(placeX(positionX)) + ' ' + formatNumber(placeY(positionY))
  const buildRectangle = (left, top, width, height) => place(left, top + height) + ' '
    + formatNumber(width * pagePlace.scale) + ' ' + formatNumber(height * pagePlace.scale) + ' re'
  const startStroke = (oneShape) => formatColor(oneShape.color) + ' RG ' + formatNumber(oneShape.lineWidth * pagePlace.scale) + ' w '

  const convertByKind = {
    rectangle: (oneShape) => formatColor(oneShape.color) + ' rg ' + buildRectangle(oneShape.left, oneShape.top, oneShape.width, oneShape.height) + ' f',
    line: (oneShape) => startStroke(oneShape) + place(oneShape.fromX, oneShape.fromY) + ' m ' + place(oneShape.toX, oneShape.toY) + ' l S',
    curve: (oneShape) => startStroke(oneShape) + place(oneShape.startX, oneShape.startY) + ' m ' + oneShape.segments.map((oneSegment) => (
      place(oneSegment.firstControlX, oneSegment.firstControlY) + ' ' + place(oneSegment.secondControlX, oneSegment.secondControlY) + ' '
        + place(oneSegment.endX, oneSegment.endY) + ' c'
    )).join(' ') + ' S',
    circle({ centerX, centerY, radius, color }) {
      const control = radius * CIRCLE_CONTROL
      const quarters = [
        [radius, control, control, radius, 0, radius], [-control, radius, -radius, control, -radius, 0],
        [-radius, -control, -control, -radius, 0, -radius], [control, -radius, radius, -control, radius, 0]
      ]
      return formatColor(color) + ' rg ' + place(centerX + radius, centerY) + ' m ' + quarters.map((oneQuarter) => (
        [0, 2, 4].map((offsetIndex) => place(centerX + oneQuarter[offsetIndex], centerY + oneQuarter[offsetIndex + 1])).join(' ') + ' c'
      )).join(' ') + ' f'
    },
    text({ text, positionX, positionY, fontSize, color, anchor, isTurned }) {
      const shownSize = fontSize * pagePlace.scale
      const shift = { start: 0, middle: 0.5, end: 1 }[anchor] * measurePdfText(text, shownSize)
      const textX = placeX(positionX) - (isTurned ? 0 : shift)
      const textY = placeY(positionY) - (isTurned ? shift : 0)
      return 'BT /F1 ' + formatNumber(shownSize) + ' Tf ' + formatColor(color) + ' rg ' + (isTurned ? '0 1 -1 0 ' : '1 0 0 1 ')
        + formatNumber(textX) + ' ' + formatNumber(textY) + ' Tm ' + encodePdfText(text) + ' Tj ET'
    }
  }
  const clipCommand = buildRectangle(clipArea.left, clipArea.top, clipArea.right - clipArea.left, clipArea.bottom - clipArea.top) + ' W n '
  return ['q', ...shapes.map((oneShape) => {
    const shapeCommand = convertByKind[oneShape.kind](oneShape)
    return oneShape.isInPlot ? 'q ' + clipCommand + shapeCommand + ' Q' : shapeCommand
  }), 'Q']
}
