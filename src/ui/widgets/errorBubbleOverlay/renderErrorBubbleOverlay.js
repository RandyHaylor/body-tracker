// Generic full-screen error overlay. Mirrors v1 ErrorBubbleOverlay.vue: a
// dark backdrop with a centered BouncingBubble (compactLayout) whose greeting
// text is the supplied error message. Popping the bubble fires onDismissed.

import { renderBouncingBubble } from '../bouncingBubble/renderBouncingBubble.js'

export function renderErrorBubbleOverlay(rootElement, overlayOptions, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const optionsToUse = overlayOptions || {}
  const callbacksToUse = eventCallbacks || {}
  const errorMessageText = optionsToUse.errorMessage || ''

  const overlayContainer = ownerDocument.createElement('div')
  overlayContainer.className = 'bt-error-bubble-overlay-root bt-pop-up'

  const backdropElement = ownerDocument.createElement('div')
  backdropElement.className = 'bt-error-bubble-overlay-backdrop'
  overlayContainer.appendChild(backdropElement)

  const bubbleHostElement = ownerDocument.createElement('div')
  bubbleHostElement.className = 'bt-error-bubble-overlay-bubble-host'
  overlayContainer.appendChild(bubbleHostElement)

  rootElement.appendChild(overlayContainer)

  const cleanupBubble = renderBouncingBubble(
    bubbleHostElement,
    { greetingText: errorMessageText, useCompactLayout: true },
    {
      onBubblePopped() {
        if (typeof callbacksToUse.onDismissed === 'function') callbacksToUse.onDismissed()
      }
    }
  )

  return function cleanupErrorBubbleOverlay() {
    if (typeof cleanupBubble === 'function') cleanupBubble()
    if (overlayContainer.parentNode === rootElement) {
      rootElement.removeChild(overlayContainer)
    }
  }
}
