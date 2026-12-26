// Draws a laid-out graph (see layOutGraph) as an SVG element.

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'
let clipCount = 0

export function renderGraphLayoutAsSvg(ownerDocument, graphLayout) {
  function appendDrawing(parentElement, tagName, attributes) {
    const drawnElement = ownerDocument.createElementNS(SVG_NAMESPACE, tagName)
    for (const [attributeName, attributeValue] of Object.entries(attributes)) drawnElement.setAttribute(attributeName, String(attributeValue))
    parentElement.appendChild(drawnElement)
    return drawnElement
  }
  const { width, height, clipArea, shapes } = graphLayout
  const svgElement = ownerDocument.createElementNS(SVG_NAMESPACE, 'svg')
  svgElement.setAttribute('width', String(width))
  svgElement.setAttribute('height', String(height))
  svgElement.setAttribute('viewBox', '0 0 ' + width + ' ' + height)
  clipCount += 1
  const clipName = 'bt-graph-plot-' + clipCount
  appendDrawing(appendDrawing(svgElement, 'clipPath', { id: clipName }), 'rect', {
    x: clipArea.left, y: clipArea.top, width: clipArea.right - clipArea.left, height: clipArea.bottom - clipArea.top
  })

  const drawByKind = {
    rectangle: (parentElement, oneShape) => appendDrawing(parentElement, 'rect', {
      x: oneShape.left, y: oneShape.top, width: oneShape.width, height: oneShape.height, fill: oneShape.color
    }),
    line: (parentElement, oneShape) => appendDrawing(parentElement, 'line', {
      x1: oneShape.fromX, y1: oneShape.fromY, x2: oneShape.toX, y2: oneShape.toY, stroke: oneShape.color, 'stroke-width': oneShape.lineWidth
    }),
    curve: (parentElement, oneShape) => appendDrawing(parentElement, 'path', {
      d: 'M' + oneShape.startX + ' ' + oneShape.startY + oneShape.segments.map((oneSegment) => 'C' + [
        oneSegment.firstControlX, oneSegment.firstControlY, oneSegment.secondControlX, oneSegment.secondControlY, oneSegment.endX, oneSegment.endY
      ].join(' ')).join(''),
      fill: 'none', stroke: oneShape.color, 'stroke-width': oneShape.lineWidth
    }),
    circle: (parentElement, oneShape) => appendDrawing(parentElement, 'circle', {
      cx: oneShape.centerX, cy: oneShape.centerY, r: oneShape.radius, fill: oneShape.color
    }),
    text(parentElement, oneShape) {
      const textElement = appendDrawing(parentElement, 'text', {
        'font-size': oneShape.fontSize, fill: oneShape.color, 'text-anchor': oneShape.anchor,
        ...(oneShape.isTurned
          ? { transform: 'translate(' + oneShape.positionX + ' ' + oneShape.positionY + ') rotate(-90)' }
          : { x: oneShape.positionX, y: oneShape.positionY })
      })
      textElement.textContent = oneShape.text
    }
  }
  for (const oneShape of shapes) {
    const parentElement = oneShape.isInPlot ? appendDrawing(svgElement, 'g', { 'clip-path': 'url(#' + clipName + ')' }) : svgElement
    drawByKind[oneShape.kind](parentElement, oneShape)
  }
  return svgElement
}
