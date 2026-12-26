// A graph that can be zoomed (two fingers, or the wheel) and dragged through time,
// with a bar below that shows which part is seen and can be dragged too, as in
// version 1. A tap shows the value of the nearest point.
//
// Signature: renderGraphView(rootElement, graphState)
//   graphState: see layOutGraph, without view and width. sources: not empty
// Returns { changeGraph(changedState), showEverything(), readView(), removeGraphView() }.

import { findTimeBounds } from '../../../graphs/findTimeBounds.js'
import { layOutGraph } from '../../../graphs/layOutGraph.js'
import { moveTimeView } from '../../../graphs/moveTimeView.js'
import { renderGraphLayoutAsSvg } from '../../../graphs/renderGraphLayoutAsSvg.js'
import { zoomTimeView } from '../../../graphs/zoomTimeView.js'
import { formatDateAndTime } from '../../formatting/formatDateAndTime.js'

const WIDTH_BEFORE_LAYOUT = 340
const WHEEL_ZOOM_STRENGTH = 0.002
// Less movement than this is a tap.
const LONGEST_TAP_MOVEMENT = 8
const SMALLEST_THUMB_PERCENT = 4

export function renderGraphView(rootElement, graphState) {
  const ownerDocument = rootElement.ownerDocument
  const pageWindow = ownerDocument.defaultView
  let shownState = graphState
  let bounds = findTimeBounds(graphState.sources)
  let view = { ...bounds }
  let graphLayout = null
  let chosenPoint = null
  // pointerId -> { clientX, clientY } of the fingers on the graph.
  const activePointers = new Map()
  let movedDistance = 0

  function appendElement(containerElement, className) {
    const createdElement = ownerDocument.createElement('div')
    createdElement.className = className
    containerElement.appendChild(createdElement)
    return createdElement
  }
  const viewElement = appendElement(rootElement, 'bt-graph-view')
  const plotHost = appendElement(viewElement, 'bt-graph-view-host')
  const barElement = appendElement(viewElement, 'bt-graph-view-bar')
  const thumbElement = appendElement(barElement, 'bt-graph-view-bar-thumb')
  const valueElement = appendElement(viewElement, 'bt-graph-view-value')
  valueElement.setAttribute('role', 'status')

  function redrawGraph() {
    graphLayout = layOutGraph({ ...shownState, view, width: plotHost.clientWidth || WIDTH_BEFORE_LAYOUT })
    const svgElement = renderGraphLayoutAsSvg(ownerDocument, graphLayout)
    svgElement.setAttribute('class', 'bt-graph-view-plot')
    svgElement.setAttribute('role', 'img')
    svgElement.setAttribute('aria-label', 'Graph of ' + shownState.sources.map((oneSource) => oneSource.sourceName).join(', '))
    const shownPoint = chosenPoint && graphLayout.points.find((onePoint) => onePoint.time === chosenPoint.time && onePoint.seriesName === chosenPoint.seriesName)
    if (shownPoint) {
      const ringElement = ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'ellipse')
      for (const [attributeName, attributeValue] of [['cx', shownPoint.pointX], ['cy', shownPoint.pointY], ['rx', 8], ['ry', 8], ['fill', 'none'], ['stroke', shownPoint.color], ['stroke-width', 2]]) {
        ringElement.setAttribute(attributeName, String(attributeValue))
      }
      svgElement.appendChild(ringElement)
    }
    plotHost.replaceChildren(svgElement)
    valueElement.textContent = shownPoint
      ? shownPoint.seriesName + ' ' + shownPoint.valueText + ' · ' + formatDateAndTime(new Date(shownPoint.time).toISOString())
      : 'Tap a point to see its value.'
    const wholeLength = bounds.endTime - bounds.startTime
    thumbElement.style.left = (view.startTime - bounds.startTime) / wholeLength * 100 + '%'
    thumbElement.style.width = Math.max((view.endTime - view.startTime) / wholeLength * 100, SMALLEST_THUMB_PERCENT) + '%'
  }

  const readPlotLeft = () => plotHost.getBoundingClientRect().left
  const readTimePerPixel = () => (view.endTime - view.startTime) / (graphLayout.plotArea.right - graphLayout.plotArea.left)
  const findTimeAt = (clientX) => view.startTime + (clientX - readPlotLeft() - graphLayout.plotArea.left) * readTimePerPixel()

  function changeView(changedView) {
    view = changedView
    redrawGraph()
  }

  function showNearestValue(clientX, clientY) {
    const { left, top } = plotHost.getBoundingClientRect()
    const measureDistance = (onePoint) => Math.hypot(clientX - left - onePoint.pointX, clientY - top - onePoint.pointY)
    chosenPoint = graphLayout.points.reduce(
      (nearestPoint, onePoint) => (!nearestPoint || measureDistance(onePoint) < measureDistance(nearestPoint) ? onePoint : nearestPoint), null
    )
    redrawGraph()
  }

  plotHost.addEventListener('pointerdown', function startTouch(pointerEvent) {
    if (activePointers.size === 0) movedDistance = 0
    activePointers.set(pointerEvent.pointerId, { clientX: pointerEvent.clientX, clientY: pointerEvent.clientY })
    // Keeps getting the moves when the finger leaves the graph.
    if (pointerEvent.pointerId !== undefined && plotHost.setPointerCapture) {
      try { plotHost.setPointerCapture(pointerEvent.pointerId) } catch (captureError) { void captureError }
    }
  })
  plotHost.addEventListener('pointermove', function followTouch(pointerEvent) {
    const formerPosition = activePointers.get(pointerEvent.pointerId)
    if (!formerPosition) return
    const formerPositions = [...activePointers.values()]
    activePointers.set(pointerEvent.pointerId, { clientX: pointerEvent.clientX, clientY: pointerEvent.clientY })
    movedDistance += Math.hypot(pointerEvent.clientX - formerPosition.clientX, pointerEvent.clientY - formerPosition.clientY)
    if (activePointers.size === 1) {
      if (movedDistance > LONGEST_TAP_MOVEMENT) changeView(moveTimeView(view, bounds, (formerPosition.clientX - pointerEvent.clientX) * readTimePerPixel()))
      return
    }
    const currentPositions = [...activePointers.values()]
    const measureSpread = ([firstPosition, secondPosition]) => Math.max(Math.abs(firstPosition.clientX - secondPosition.clientX), 1)
    changeView(zoomTimeView(
      view, bounds, findTimeAt((currentPositions[0].clientX + currentPositions[1].clientX) / 2),
      measureSpread(currentPositions) / measureSpread(formerPositions)
    ))
  })
  function endTouch(pointerEvent) {
    const wasTap = pointerEvent.type === 'pointerup' && activePointers.size === 1 && movedDistance <= LONGEST_TAP_MOVEMENT
    activePointers.delete(pointerEvent.pointerId)
    if (wasTap) showNearestValue(pointerEvent.clientX, pointerEvent.clientY)
  }
  plotHost.addEventListener('pointerup', endTouch)
  plotHost.addEventListener('pointercancel', endTouch)
  plotHost.addEventListener('wheel', function zoomWithWheel(wheelEvent) {
    wheelEvent.preventDefault()
    changeView(zoomTimeView(view, bounds, findTimeAt(wheelEvent.clientX), Math.exp(-wheelEvent.deltaY * WHEEL_ZOOM_STRENGTH)))
  }, { passive: false })

  let thumbPointerX = null
  thumbElement.addEventListener('pointerdown', function grabThumb(pointerEvent) {
    thumbPointerX = pointerEvent.clientX
    if (pointerEvent.pointerId !== undefined && thumbElement.setPointerCapture) {
      try { thumbElement.setPointerCapture(pointerEvent.pointerId) } catch (captureError) { void captureError }
    }
  })
  thumbElement.addEventListener('pointermove', function dragThumb(pointerEvent) {
    if (thumbPointerX === null) return
    const movedTime = (pointerEvent.clientX - thumbPointerX) / (barElement.clientWidth || WIDTH_BEFORE_LAYOUT) * (bounds.endTime - bounds.startTime)
    thumbPointerX = pointerEvent.clientX
    changeView(moveTimeView(view, bounds, movedTime))
  })
  function releaseThumb() { thumbPointerX = null }
  thumbElement.addEventListener('pointerup', releaseThumb)
  thumbElement.addEventListener('pointercancel', releaseThumb)

  let drawnWidth = plotHost.clientWidth
  function redrawForNewWidth() {
    if (plotHost.clientWidth === drawnWidth) return
    drawnWidth = plotHost.clientWidth
    redrawGraph()
  }
  pageWindow.addEventListener('resize', redrawForNewWidth)
  redrawGraph()

  return {
    changeGraph(changedState) {
      shownState = { ...shownState, ...changedState }
      redrawGraph()
    },
    showEverything() {
      bounds = findTimeBounds(shownState.sources)
      chosenPoint = null
      changeView({ ...bounds })
    },
    readView: () => view,
    removeGraphView() {
      pageWindow.removeEventListener('resize', redrawForNewWidth)
      viewElement.remove()
    }
  }
}
