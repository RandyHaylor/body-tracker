// Modal overlay listing the predefined topic color palette as tappable
// swatches. Mirrors v1: migrane-tracker_t_stitch/src/components/ColorPickerOverlay.vue.
//
// Signature: renderColorPickerOverlay(rootElement, applicationState, eventCallbacks)
// eventCallbacks: { onColorSelected(topicColor), onCancelled() }
// Returns a cleanup function.

import { topicColorPalette } from '../../../colors/topicColorPalette.js'

export function renderColorPickerOverlay(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()

  const overlayRootElement = ownerDocument.createElement('div')
  overlayRootElement.className = 'bt-color-picker-overlay-root bt-pop-up'

  const backdropElement = ownerDocument.createElement('div')
  backdropElement.className = 'bt-color-picker-overlay-backdrop'
  backdropElement.setAttribute('data-testid', 'bt-color-picker-overlay-backdrop')
  overlayRootElement.appendChild(backdropElement)

  const panelElement = ownerDocument.createElement('div')
  panelElement.className = 'bt-color-picker-overlay-panel'
  overlayRootElement.appendChild(panelElement)

  const handleBackdropClick = function handleBackdropClick() {
    if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
      eventCallbacks.onCancelled()
    }
  }
  backdropElement.addEventListener('click', handleBackdropClick)

  const swatchClickHandlers = []

  for (let paletteIndex = 0; paletteIndex < topicColorPalette.length; paletteIndex++) {
    const oneTopicColor = topicColorPalette[paletteIndex]
    const swatchButton = ownerDocument.createElement('button')
    swatchButton.type = 'button'
    swatchButton.className = 'bt-color-picker-overlay-swatch'
    swatchButton.setAttribute('data-testid', 'bt-color-picker-overlay-swatch-' + paletteIndex)
    swatchButton.style.backgroundColor = oneTopicColor.hex
    swatchButton.title = oneTopicColor.name

    const handleSwatchClick = function handleSwatchClick() {
      if (eventCallbacks && typeof eventCallbacks.onColorSelected === 'function') {
        eventCallbacks.onColorSelected(oneTopicColor)
      }
    }
    swatchButton.addEventListener('click', handleSwatchClick)
    swatchClickHandlers.push({ swatchButton, handleSwatchClick })

    panelElement.appendChild(swatchButton)
  }

  rootElement.appendChild(overlayRootElement)

  return function cleanupColorPickerOverlay() {
    backdropElement.removeEventListener('click', handleBackdropClick)
    for (const oneRegistration of swatchClickHandlers) {
      oneRegistration.swatchButton.removeEventListener('click', oneRegistration.handleSwatchClick)
    }
    rootElement.replaceChildren()
  }
}
