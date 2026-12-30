// BouncingBubble widget. A round, glossy "heartbeat" bubble that pops on tap
// (or a horizontal swipe past the threshold). Mirrors v1 BouncingBubble.vue:
//   - pure tap (drag distance <= 5px) always pops
//   - drag beyond the threshold pops; smaller drag does NOT pop
//   - pop animation duration: 300ms (no screen transition path)
//   - exposes onBubbleTapped (fired immediately on pointerup-as-tap) and
//     onBubblePopped (fired after pop animation completes)
// It is a button, so that screen readers and the Enter and Space keys pop it too:
// they send only a click.
//
// Signature: renderBouncingBubble(rootElement, applicationState, eventCallbacks).
//   applicationState: {
//     greetingText?: string,
//     smallText?: string, on a line of its own below the greeting
//     useCompactLayout?: boolean,
//     bubbleSizePx?: number,
//     fillsItsPlace?: boolean, as large as rootElement instead of bubbleSizePx
//     lockVerticalDrag?: boolean,
//     comesBackAfterPop?: boolean, for a screen that can stay open after a tap
//     bubbleColorHex?: string, a hex color or 'var(--color-accent)'
//   }
//   eventCallbacks: {
//     onBubbleTapped?: () => void,
//     onBubblePopped?: () => void
//   }

import { checkWhetherBubbleColorIsLight } from '../../../colors/checkWhetherBubbleColorIsLight.js'

const ACCENT_COLOR = 'var(--color-accent)'
const POP_ANIMATION_DURATION_MS = 300
const TAP_VS_DRAG_THRESHOLD_PX = 5
const SAME_TAP_DISTANCE_PX = 10
const SAME_TAP_DURATION_MS = 400
const MINIMUM_HORIZONTAL_SWIPE_DISTANCE_PX = 50
const DEFAULT_BUBBLE_SIZE_PX = 200
// A bubble pulses about every 7 seconds, each at its own moment and a little faster or
// slower than the others, so they never pulse all together (user, 2026-12-29).
const SHORTEST_HEARTBEAT_SECONDS = 6
const LONGEST_HEARTBEAT_SECONDS = 8
const POP_IN_SECONDS = 0.3
const DEFAULT_GREETING_TEXT = 'Hello'

export function renderBouncingBubble(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()

  const greetingTextValue = typeof applicationState?.greetingText === 'string'
    ? applicationState.greetingText
    : DEFAULT_GREETING_TEXT
  const bubbleSizePx = typeof applicationState?.bubbleSizePx === 'number'
    ? applicationState.bubbleSizePx
    : DEFAULT_BUBBLE_SIZE_PX
  const useCompactLayout = Boolean(applicationState?.useCompactLayout)
  const lockVerticalDrag = Boolean(applicationState?.lockVerticalDrag)
  const bubbleColorHex = typeof applicationState?.bubbleColorHex === 'string'
    ? applicationState.bubbleColorHex
    : null

  const bubbleWrapperElement = ownerDocument.createElement('div')
  bubbleWrapperElement.className = 'bt-bouncing-bubble-wrapper'
  const heartbeatSeconds = SHORTEST_HEARTBEAT_SECONDS + Math.random() * (LONGEST_HEARTBEAT_SECONDS - SHORTEST_HEARTBEAT_SECONDS)
  bubbleWrapperElement.style.setProperty('--heartbeat-seconds', heartbeatSeconds.toFixed(2) + 's')
  bubbleWrapperElement.style.setProperty('--heartbeat-delay', (POP_IN_SECONDS + Math.random() * heartbeatSeconds).toFixed(2) + 's')
  bubbleWrapperElement.style.setProperty('--bubble-size', applicationState?.fillsItsPlace ? '100%' : `${bubbleSizePx}px`)
  if (bubbleColorHex) {
    bubbleWrapperElement.classList.add('bt-bouncing-bubble-wrapper--colored')
    bubbleWrapperElement.style.setProperty('--bubble-color-hex', bubbleColorHex)
    if (bubbleColorHex === ACCENT_COLOR) {
      bubbleWrapperElement.classList.add('bt-bouncing-bubble-wrapper--accent')
    } else if (checkWhetherBubbleColorIsLight(bubbleColorHex)) {
      bubbleWrapperElement.classList.add('bt-bouncing-bubble-wrapper--light')
    }
  }
  rootElement.appendChild(bubbleWrapperElement)

  const bubbleSurfaceElement = ownerDocument.createElement('button')
  bubbleSurfaceElement.type = 'button'
  bubbleSurfaceElement.className = 'bt-bouncing-bubble-surface'
  const smallText = applicationState?.smallText
  bubbleSurfaceElement.setAttribute('aria-label', smallText ? greetingTextValue + ' ' + smallText : greetingTextValue)
  if (lockVerticalDrag) {
    bubbleSurfaceElement.style.touchAction = 'pan-y'
  }
  bubbleWrapperElement.appendChild(bubbleSurfaceElement)

  const greetingTextElement = ownerDocument.createElement('span')
  greetingTextElement.className = 'bt-bouncing-bubble-greeting-text'
  if (useCompactLayout) {
    greetingTextElement.classList.add('bt-bouncing-bubble-greeting-text--compact')
  }
  greetingTextElement.textContent = greetingTextValue
  if (smallText) {
    const smallTextElement = ownerDocument.createElement('span')
    smallTextElement.className = 'bt-bouncing-bubble-small-text'
    smallTextElement.textContent = smallText
    greetingTextElement.appendChild(smallTextElement)
  }
  // The button already says it.
  greetingTextElement.setAttribute('aria-hidden', 'true')
  bubbleWrapperElement.appendChild(greetingTextElement)

  let isDragging = false
  let pointerStartClientX = 0
  let pointerStartClientY = 0
  let maximumPointerDragDistancePx = 0
  let pendingPopTimeoutId = null
  // A touch or the mouse was just lifted: a click that comes now belongs to it.
  let gestureEndTimeoutId = null

  bubbleSurfaceElement.addEventListener('pointerdown', handlePointerDown)
  bubbleSurfaceElement.addEventListener('pointermove', handlePointerMove)
  bubbleSurfaceElement.addEventListener('pointerup', handlePointerUp)
  bubbleSurfaceElement.addEventListener('click', handleClick)

  function handlePointerDown(domEvent) {
    isDragging = true
    pointerStartClientX = domEvent.clientX
    pointerStartClientY = domEvent.clientY
    maximumPointerDragDistancePx = 0
    if (typeof bubbleSurfaceElement.setPointerCapture === 'function' && domEvent.pointerId !== undefined) {
      try { bubbleSurfaceElement.setPointerCapture(domEvent.pointerId) } catch (pointerCaptureError) { void pointerCaptureError }
    }
  }

  function handlePointerMove(domEvent) {
    if (!isDragging) return
    const dragOffsetX = domEvent.clientX - pointerStartClientX
    const absoluteDragOffsetX = Math.abs(dragOffsetX)
    if (absoluteDragOffsetX > maximumPointerDragDistancePx) {
      maximumPointerDragDistancePx = absoluteDragOffsetX
    }
  }

  // The browser still sends a click for the same tap. The next screen is there
  // by then, so it would press whatever is under the finger.
  function ignoreClickOfThisTap({ clientX, clientY }) {
    function stopSameClick(clickEvent) {
      // detail 0: not from a finger or a mouse, but from a keyboard.
      if (clickEvent.detail === 0) return
      if (Math.hypot(clickEvent.clientX - clientX, clickEvent.clientY - clientY) > SAME_TAP_DISTANCE_PX) return
      clickEvent.stopPropagation()
      clickEvent.preventDefault()
      stopListening()
    }
    function stopListening() { ownerDocument.removeEventListener('click', stopSameClick, true) }
    ownerDocument.addEventListener('click', stopSameClick, true)
    globalThis.setTimeout(stopListening, SAME_TAP_DURATION_MS)
  }

  function forgetGesture() {
    globalThis.clearTimeout(gestureEndTimeoutId)
    gestureEndTimeoutId = null
  }

  function handleClick() {
    const belongsToGesture = gestureEndTimeoutId !== null
    forgetGesture()
    if (!belongsToGesture && pendingPopTimeoutId === null) popBubble()
  }

  function handlePointerUp(domEvent) {
    if (!isDragging) return
    isDragging = false
    forgetGesture()
    gestureEndTimeoutId = globalThis.setTimeout(forgetGesture, SAME_TAP_DURATION_MS)
    const horizontalSwipeDistancePx = domEvent.clientX - pointerStartClientX
    const verticalSwipeDistancePx = domEvent.clientY - pointerStartClientY
    void verticalSwipeDistancePx
    const wasActualDrag = maximumPointerDragDistancePx > TAP_VS_DRAG_THRESHOLD_PX
    const shouldPopBubble = !wasActualDrag
      ? true
      : Math.abs(horizontalSwipeDistancePx) >= MINIMUM_HORIZONTAL_SWIPE_DISTANCE_PX
    if (!shouldPopBubble) return
    ignoreClickOfThisTap(domEvent)
    popBubble()
  }

  function popBubble() {
    if (eventCallbacks && typeof eventCallbacks.onBubbleTapped === 'function') {
      eventCallbacks.onBubbleTapped()
    }
    bubbleWrapperElement.classList.add('bt-bouncing-bubble-wrapper--popping')
    bubbleSurfaceElement.classList.add('bt-bouncing-bubble-surface--popping')
    pendingPopTimeoutId = globalThis.setTimeout(() => {
      pendingPopTimeoutId = null
      if (applicationState?.comesBackAfterPop) {
        bubbleWrapperElement.classList.remove('bt-bouncing-bubble-wrapper--popping')
        bubbleSurfaceElement.classList.remove('bt-bouncing-bubble-surface--popping')
      } else {
        bubbleWrapperElement.style.display = 'none'
      }
      if (eventCallbacks && typeof eventCallbacks.onBubblePopped === 'function') {
        eventCallbacks.onBubblePopped()
      }
    }, POP_ANIMATION_DURATION_MS)
  }

  return function cleanupBouncingBubble() {
    bubbleSurfaceElement.removeEventListener('pointerdown', handlePointerDown)
    bubbleSurfaceElement.removeEventListener('pointermove', handlePointerMove)
    bubbleSurfaceElement.removeEventListener('pointerup', handlePointerUp)
    bubbleSurfaceElement.removeEventListener('click', handleClick)
    forgetGesture()
    if (pendingPopTimeoutId !== null) {
      globalThis.clearTimeout(pendingPopTimeoutId)
      pendingPopTimeoutId = null
    }
    rootElement.replaceChildren()
  }
}
