// One value that turns like a wheel: swiped, with the mouse wheel, or with the
// arrow keys. Higher values come from above. A tap is told to the caller.
//
// Signature: renderSpinningField(parentElement, fieldOptions, eventCallbacks)
//   fieldOptions:   { accessibleName, startIndex, readValueCount(), describeValue(valueIndex),
//                     isEndless: after the last value comes the first,
//                     rowHeight: in pixels, sideRowCount: values drawn above and below }
//   eventCallbacks: { onSettled(): it stands still on a new value,
//                     onTapped(rowsAbove): 0 for a tap on the value itself }
// Returns { fieldElement, readIndex(), showIndex(valueIndex), changeBy(stepCount),
//           finishMove(): jumps to where it is turning to; does not call onSettled }.

const TURN_MILLISECONDS = 150
const DRAG_START_PIXELS = 6
// A swipe goes on turning with the speed of its last moments.
const SPEED_WINDOW_MILLISECONDS = 90
const MOST_SPUN_ROWS = 30
const MOUSE_WHEEL_PIXELS_PER_STEP = 40

export function renderSpinningField(parentElement, fieldOptions, eventCallbacks) {
  const { accessibleName, startIndex, readValueCount, describeValue, isEndless, rowHeight, sideRowCount } = fieldOptions
  const pageWindow = parentElement.ownerDocument.defaultView
  const turnsAtOnce = !pageWindow.matchMedia || pageWindow.matchMedia('(prefers-reduced-motion: reduce)').matches
  // Between two whole numbers while it turns.
  let position = startIndex
  // Where it is turning to, or null.
  let goalPosition = null
  let frameNumber = 0
  let currentDrag = null
  let wasDragged = false
  let mouseWheelPixels = 0

  const fieldElement = parentElement.ownerDocument.createElement('div')
  fieldElement.className = 'bt-spinning-field'
  fieldElement.tabIndex = 0
  fieldElement.setAttribute('role', 'spinbutton')
  fieldElement.setAttribute('aria-label', accessibleName)
  parentElement.appendChild(fieldElement)

  const wrapIndex = (anyIndex) => ((anyIndex % readValueCount()) + readValueCount()) % readValueCount()
  const limitPosition = (anyPosition) => (isEndless ? anyPosition : Math.max(0, Math.min(readValueCount() - 1, anyPosition)))
  const readIndex = () => wrapIndex(Math.round(position))

  function drawValues() {
    const middleIndex = Math.round(position)
    const valueElements = []
    for (let rowShift = -sideRowCount; rowShift <= sideRowCount; rowShift++) {
      const rowIndex = middleIndex + rowShift
      if (!isEndless && (rowIndex < 0 || rowIndex >= readValueCount())) continue
      const distance = rowIndex - position
      const nearness = Math.max(0, 1 - Math.abs(distance))
      const valueElement = fieldElement.ownerDocument.createElement('span')
      valueElement.className = 'bt-spinning-field-value'
      valueElement.textContent = describeValue(wrapIndex(rowIndex))
      valueElement.style.transform = 'translateY(' + -distance * rowHeight + 'px) scale(' + (0.7 + 0.3 * nearness) + ')'
      valueElement.style.opacity = String(0.45 + 0.55 * nearness)
      valueElements.push(valueElement)
    }
    fieldElement.replaceChildren(...valueElements)
    fieldElement.setAttribute('aria-valuetext', describeValue(readIndex()))
  }

  function showIndex(valueIndex) {
    pageWindow.cancelAnimationFrame(frameNumber)
    goalPosition = null
    position = valueIndex
    drawValues()
  }

  function finishMove() {
    if (goalPosition !== null) showIndex(wrapIndex(goalPosition))
  }

  function turnTo(newGoalPosition, turnMilliseconds = TURN_MILLISECONDS) {
    pageWindow.cancelAnimationFrame(frameNumber)
    goalPosition = limitPosition(newGoalPosition)
    if (turnsAtOnce) {
      finishMove()
      eventCallbacks.onSettled()
      return
    }
    const formerPosition = position
    const startMilliseconds = pageWindow.performance.now()
    function drawNextFrame(frameMilliseconds) {
      // The screen may be gone, for example because the app locked.
      if (!fieldElement.isConnected) return
      const turnedPart = Math.min(1, Math.max(0, (frameMilliseconds - startMilliseconds) / turnMilliseconds))
      if (turnedPart === 1) {
        finishMove()
        eventCallbacks.onSettled()
        return
      }
      position = formerPosition + (goalPosition - formerPosition) * (1 - (1 - turnedPart) ** 3)
      drawValues()
      frameNumber = pageWindow.requestAnimationFrame(drawNextFrame)
    }
    frameNumber = pageWindow.requestAnimationFrame(drawNextFrame)
  }
  const changeBy = (stepCount) => turnTo(Math.round(goalPosition ?? position) + stepCount)

  fieldElement.addEventListener('pointerdown', function startDrag(pointerEvent) {
    if (pointerEvent.button) return
    wasDragged = false
    finishMove()
    fieldElement.setPointerCapture?.(pointerEvent.pointerId)
    currentDrag = { startY: pointerEvent.clientY, startPosition: position, lastPoints: [[pointerEvent.timeStamp, pointerEvent.clientY]] }
  })
  fieldElement.addEventListener('pointermove', function followFinger(pointerEvent) {
    if (!currentDrag) return
    const draggedPixels = pointerEvent.clientY - currentDrag.startY
    if (!wasDragged && Math.abs(draggedPixels) < DRAG_START_PIXELS) return
    wasDragged = true
    currentDrag.lastPoints.push([pointerEvent.timeStamp, pointerEvent.clientY])
    currentDrag.lastPoints = currentDrag.lastPoints.filter(([pointTime]) => pointerEvent.timeStamp - pointTime < SPEED_WINDOW_MILLISECONDS)
    position = limitPosition(currentDrag.startPosition + draggedPixels / rowHeight)
    drawValues()
  })
  fieldElement.addEventListener('pointerup', function letGo(pointerEvent) {
    if (!currentDrag) return
    // After a pause there is no speed left.
    const [[firstTime, firstY]] = [...currentDrag.lastPoints.filter(([pointTime]) => pointerEvent.timeStamp - pointTime < SPEED_WINDOW_MILLISECONDS), [pointerEvent.timeStamp, pointerEvent.clientY]]
    currentDrag = null
    if (!wasDragged) return
    const elapsedMilliseconds = pointerEvent.timeStamp - firstTime
    const pixelsPerMillisecond = elapsedMilliseconds > 8 ? (pointerEvent.clientY - firstY) / elapsedMilliseconds : 0
    const spunRows = Math.max(-MOST_SPUN_ROWS, Math.min(MOST_SPUN_ROWS, pixelsPerMillisecond * 260 / rowHeight))
    turnTo(Math.round(position + spunRows), 180 + Math.min(900, Math.abs(spunRows) * 70))
  })
  fieldElement.addEventListener('pointercancel', function stopDrag() {
    if (!currentDrag) return
    currentDrag = null
    if (wasDragged) turnTo(Math.round(position))
  })
  // A click also comes from a screen reader, without the events above.
  fieldElement.addEventListener('click', function tellTap(clickEvent) {
    if (wasDragged) {
      wasDragged = false
      return
    }
    const { top, height } = fieldElement.getBoundingClientRect()
    eventCallbacks.onTapped(clickEvent.detail === 0 ? 0 : Math.round((top + height / 2 - clickEvent.clientY) / rowHeight))
  })
  fieldElement.addEventListener('wheel', function turnWithMouse(wheelEvent) {
    wheelEvent.preventDefault()
    mouseWheelPixels += wheelEvent.deltaMode ? wheelEvent.deltaY * 30 : wheelEvent.deltaY
    if (Math.abs(mouseWheelPixels) < MOUSE_WHEEL_PIXELS_PER_STEP) return
    changeBy(-Math.sign(mouseWheelPixels))
    mouseWheelPixels = 0
  }, { passive: false })
  fieldElement.addEventListener('keydown', function turnWithKeys(keyEvent) {
    if (keyEvent.key === 'ArrowUp') changeBy(1)
    else if (keyEvent.key === 'ArrowDown') changeBy(-1)
    else if (keyEvent.key === 'Enter' || keyEvent.key === ' ') eventCallbacks.onTapped(0)
    else return
    keyEvent.preventDefault()
  })

  drawValues()
  return { fieldElement, readIndex, showIndex, changeBy, finishMove }
}
