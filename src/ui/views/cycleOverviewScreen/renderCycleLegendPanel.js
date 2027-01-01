// The legend over the right side of the calendar screen in landscape. While it is open, a tap
// anywhere closes it and does nothing else, also on a day of the calendar (user, 2027-01-01).
//
// Signature: renderCycleLegendPanel(screenElement, legendState (see renderCycleLegend), { onClosed() })
// Returns a function that closes it without calling onClosed.

import { renderCycleLegend } from './renderCycleLegend.js'

export function renderCycleLegendPanel(screenElement, legendState, { onClosed }) {
  const ownerDocument = screenElement.ownerDocument
  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    parentElement.appendChild(createdElement)
    return createdElement
  }
  // The cover takes every tap. The layer lies in the place of the right side and dims it.
  const coverElement = appendElement(screenElement, 'div', 'bt-cycle-legend-cover')
  const layerElement = appendElement(screenElement, 'div', 'bt-cycle-legend-layer')
  const panelElement = appendElement(layerElement, 'section', 'bt-cycle-legend-panel')
  panelElement.setAttribute('role', 'dialog')
  panelElement.setAttribute('aria-label', 'Legend')
  appendElement(panelElement, 'h3', 'bt-cycle-legend-panel-title', 'Legend')
  renderCycleLegend(panelElement, { ...legendState, isInPanel: true })

  function removeLegendPanel() {
    ownerDocument.removeEventListener('keydown', closeOnEscape)
    coverElement.remove()
    layerElement.remove()
  }
  function closeLegendPanel() {
    removeLegendPanel()
    onClosed()
  }
  function closeOnEscape(keyEvent) {
    if (keyEvent.key === 'Escape') closeLegendPanel()
  }
  coverElement.addEventListener('click', closeLegendPanel)
  ownerDocument.addEventListener('keydown', closeOnEscape)
  return removeLegendPanel
}
