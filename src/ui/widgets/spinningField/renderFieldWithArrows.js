// A spinning field with an up and a down arrow beside it. An arrow changes the
// value by 1; held, it goes on, faster and faster.
//
// Signature: renderFieldWithArrows(parentElement, fieldOptions, eventCallbacks)
//   as renderSpinningField.js, which has the rest.
// Returns { fieldBoxElement, ...what renderSpinningField returns }.

import { renderSpinningField } from './renderSpinningField.js'

const HOLD_MILLISECONDS = 420
const SHORTEST_PAUSE_MILLISECONDS = 70
const ARROWS = [
  { directionName: 'up', stepCount: 1, linePath: 'M5 15l7-7 7 7' },
  { directionName: 'down', stepCount: -1, linePath: 'M5 9l7 7 7-7' }
]

export function renderFieldWithArrows(parentElement, fieldOptions, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const columnElement = ownerDocument.createElement('div')
  columnElement.className = 'bt-field-with-arrows'
  parentElement.appendChild(columnElement)
  const fieldBoxElement = ownerDocument.createElement('div')
  fieldBoxElement.className = 'bt-field-with-arrows-box'
  columnElement.appendChild(fieldBoxElement)
  const spinningField = renderSpinningField(fieldBoxElement, fieldOptions, eventCallbacks)

  for (const { directionName, stepCount, linePath } of ARROWS) {
    const arrowButton = ownerDocument.createElement('button')
    arrowButton.type = 'button'
    arrowButton.className = 'bt-field-with-arrows-arrow'
    arrowButton.setAttribute('aria-label', fieldOptions.accessibleName + ' ' + directionName)
    arrowButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + linePath + '"/></svg>'
    columnElement.appendChild(arrowButton)

    let holdTimer = 0
    let wasHeld = false
    const stopHolding = () => clearTimeout(holdTimer)
    arrowButton.addEventListener('pointerdown', function startHolding(pointerEvent) {
      stopHolding()
      wasHeld = false
      if (pointerEvent.button) return
      let pauseMilliseconds = HOLD_MILLISECONDS
      holdTimer = setTimeout(function goOn() {
        if (!arrowButton.isConnected) return
        wasHeld = true
        spinningField.changeBy(stepCount)
        pauseMilliseconds = Math.max(SHORTEST_PAUSE_MILLISECONDS, pauseMilliseconds * 0.72)
        holdTimer = setTimeout(goOn, pauseMilliseconds)
      }, pauseMilliseconds)
    })
    for (const eventName of ['pointerup', 'pointerleave', 'pointercancel']) arrowButton.addEventListener(eventName, stopHolding)
    arrowButton.addEventListener('contextmenu', (menuEvent) => menuEvent.preventDefault())
    // On the click, so that scrolling the page from here changes nothing.
    arrowButton.addEventListener('click', function changeOnce() {
      if (!wasHeld) spinningField.changeBy(stepCount)
      wasHeld = false
    })
  }
  return { fieldBoxElement, ...spinningField }
}
