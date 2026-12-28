// NumericDial widget. Horizontal scrollable dial for picking integers 0..10.
// Mirrors v1 src/components/NumericDial.vue: 11 values, left/right arrow
// buttons with clamping, click-to-select, drag-to-scroll with closest-center
// snap on release. No native typed-text input is used (numeric scroller only).
//
// Signature: renderNumericDial(rootElement, applicationState, eventCallbacks).
//   applicationState: { selectedNumericValue: number, isDisabled?: boolean }
//   eventCallbacks:   { onValueSelected?: (numericValue) => void }

const MINIMUM_DIAL_VALUE = 0
const MAXIMUM_DIAL_VALUE = 10
const DIAL_VALUE_COUNT = 11
const CLICK_VS_DRAG_THRESHOLD_PX = 5

export function renderNumericDial(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-numeric-dial')
  const initialNumericValue = clampDialValue(
    typeof applicationState?.selectedNumericValue === 'number'
      ? applicationState.selectedNumericValue
      : MINIMUM_DIAL_VALUE
  )
  const isDialDisabled = Boolean(applicationState?.isDisabled)
  if (isDialDisabled) rootElement.classList.add('bt-numeric-dial--disabled')

  let currentSelectedValue = initialNumericValue

  const dialWithArrowsContainer = ownerDocument.createElement('div')
  dialWithArrowsContainer.className = 'bt-numeric-dial-with-arrows'
  rootElement.appendChild(dialWithArrowsContainer)

  const leftArrowButton = ownerDocument.createElement('button')
  leftArrowButton.type = 'button'
  leftArrowButton.className = 'bt-numeric-dial-arrow bt-numeric-dial-arrow--left'
  leftArrowButton.textContent = '<'
  leftArrowButton.disabled = isDialDisabled
  dialWithArrowsContainer.appendChild(leftArrowButton)

  const dialWheelContainer = ownerDocument.createElement('div')
  dialWheelContainer.className = 'bt-numeric-dial-wheel'
  dialWithArrowsContainer.appendChild(dialWheelContainer)

  const dialWindowFrame = ownerDocument.createElement('div')
  dialWindowFrame.className = 'bt-numeric-dial-window'
  dialWheelContainer.appendChild(dialWindowFrame)

  const dialTrackElement = ownerDocument.createElement('div')
  dialTrackElement.className = 'bt-numeric-dial-track'
  dialWheelContainer.appendChild(dialTrackElement)

  const dialValueElements = []
  for (let dialValueIndex = 0; dialValueIndex < DIAL_VALUE_COUNT; dialValueIndex++) {
    const dialValueElement = ownerDocument.createElement('div')
    dialValueElement.className = 'bt-numeric-dial-value'
    if (dialValueIndex === currentSelectedValue) {
      dialValueElement.classList.add('bt-numeric-dial-value--selected')
    }
    dialValueElement.textContent = String(dialValueIndex)
    dialValueElement.dataset.numericValue = String(dialValueIndex)
    dialValueElement.addEventListener('click', handleDialValueClick)
    dialTrackElement.appendChild(dialValueElement)
    dialValueElements.push(dialValueElement)
  }

  const rightArrowButton = ownerDocument.createElement('button')
  rightArrowButton.type = 'button'
  rightArrowButton.className = 'bt-numeric-dial-arrow bt-numeric-dial-arrow--right'
  rightArrowButton.textContent = '>'
  rightArrowButton.disabled = isDialDisabled
  dialWithArrowsContainer.appendChild(rightArrowButton)

  leftArrowButton.addEventListener('click', handleLeftArrowClick)
  rightArrowButton.addEventListener('click', handleRightArrowClick)

  let isDragging = false
  let dragStartClientX = 0
  let dragStartScrollLeft = 0
  dialTrackElement.addEventListener('pointerdown', handleTrackPointerDown)
  dialTrackElement.addEventListener('pointermove', handleTrackPointerMove)
  dialTrackElement.addEventListener('pointerup', handleTrackPointerUp)

  scrollDialToValue(currentSelectedValue)
  // Off the page nothing has a size to scroll by, so do it once it is there.
  if (!rootElement.isConnected) globalThis.requestAnimationFrame(() => scrollDialToValue(currentSelectedValue))

  function clampDialValue(candidateValue) {
    if (candidateValue < MINIMUM_DIAL_VALUE) return MINIMUM_DIAL_VALUE
    if (candidateValue > MAXIMUM_DIAL_VALUE) return MAXIMUM_DIAL_VALUE
    return candidateValue
  }

  function updateSelectedValueAndEmit(newNumericValue) {
    if (newNumericValue === currentSelectedValue) return
    for (const dialValueElement of dialValueElements) {
      dialValueElement.classList.remove('bt-numeric-dial-value--selected')
    }
    dialValueElements[newNumericValue].classList.add('bt-numeric-dial-value--selected')
    currentSelectedValue = newNumericValue
    scrollDialToValue(newNumericValue)
    if (eventCallbacks && typeof eventCallbacks.onValueSelected === 'function') {
      eventCallbacks.onValueSelected(newNumericValue)
    }
  }

  function scrollDialToValue(targetNumericValue) {
    const targetItemElement = dialValueElements[targetNumericValue]
    if (!targetItemElement) return
    const trackCenterPx = dialTrackElement.offsetWidth / 2
    const itemCenterPx = targetItemElement.offsetLeft + targetItemElement.offsetWidth / 2
    dialTrackElement.scrollLeft = itemCenterPx - trackCenterPx
  }

  function handleDialValueClick(domEvent) {
    if (isDialDisabled) return
    const tappedNumericValue = Number(domEvent.currentTarget.dataset.numericValue)
    updateSelectedValueAndEmit(tappedNumericValue)
  }

  function handleLeftArrowClick() {
    if (isDialDisabled) return
    if (currentSelectedValue > MINIMUM_DIAL_VALUE) {
      updateSelectedValueAndEmit(currentSelectedValue - 1)
    }
  }

  function handleRightArrowClick() {
    if (isDialDisabled) return
    if (currentSelectedValue < MAXIMUM_DIAL_VALUE) {
      updateSelectedValueAndEmit(currentSelectedValue + 1)
    }
  }

  function handleTrackPointerDown(domEvent) {
    if (isDialDisabled) return
    isDragging = true
    dragStartClientX = domEvent.clientX
    dragStartScrollLeft = dialTrackElement.scrollLeft
  }

  // Only once it is a drag: while the track holds the mouse, a click goes to the
  // track instead of the number.
  function holdPointer(domEvent) {
    if (typeof dialTrackElement.setPointerCapture === 'function' && domEvent.pointerId !== undefined) {
      try { dialTrackElement.setPointerCapture(domEvent.pointerId) } catch (pointerCaptureError) { void pointerCaptureError }
    }
  }

  function handleTrackPointerMove(domEvent) {
    if (!isDragging || isDialDisabled) return
    // Let go outside the dial, before the track held the mouse.
    if (domEvent.buttons === 0) {
      isDragging = false
      return
    }
    const deltaClientX = domEvent.clientX - dragStartClientX
    if (Math.abs(deltaClientX) >= CLICK_VS_DRAG_THRESHOLD_PX) holdPointer(domEvent)
    dialTrackElement.scrollLeft = dragStartScrollLeft - deltaClientX
  }

  function handleTrackPointerUp() {
    if (!isDragging) return
    isDragging = false
    const trackCenterPx = dialTrackElement.offsetWidth / 2
    const trackScrollLeft = dialTrackElement.scrollLeft
    let closestNumericValue = currentSelectedValue
    let closestDistancePx = Infinity
    for (let dialValueIndex = 0; dialValueIndex < dialValueElements.length; dialValueIndex++) {
      const itemElement = dialValueElements[dialValueIndex]
      const itemCenterPx = itemElement.offsetLeft + itemElement.offsetWidth / 2
      const distancePx = Math.abs((trackScrollLeft + trackCenterPx) - itemCenterPx)
      if (distancePx < closestDistancePx) {
        closestDistancePx = distancePx
        closestNumericValue = dialValueIndex
      }
    }
    if (closestNumericValue !== currentSelectedValue) {
      updateSelectedValueAndEmit(closestNumericValue)
    }
  }

  return function cleanupNumericDial() {
    leftArrowButton.removeEventListener('click', handleLeftArrowClick)
    rightArrowButton.removeEventListener('click', handleRightArrowClick)
    dialTrackElement.removeEventListener('pointerdown', handleTrackPointerDown)
    dialTrackElement.removeEventListener('pointermove', handleTrackPointerMove)
    dialTrackElement.removeEventListener('pointerup', handleTrackPointerUp)
    for (const dialValueElement of dialValueElements) {
      dialValueElement.removeEventListener('click', handleDialValueClick)
    }
    rootElement.classList.remove('bt-numeric-dial')
    rootElement.classList.remove('bt-numeric-dial--disabled')
    rootElement.replaceChildren()
  }
}
