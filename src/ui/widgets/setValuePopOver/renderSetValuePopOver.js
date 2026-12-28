// A window over the screen to set one value: "Set hour", with what the caller
// puts in it. Cancel, Escape and a tap beside it close it without a change.
//
// Signature: renderSetValuePopOver(rootElement, { titleText, hasOkButton }, eventCallbacks)
//   rootElement:    the screen, so it goes away with it, also when the app locks
//   eventCallbacks: { onAccepted(): OK was tapped, onClosed() }
// Returns { bodyElement, showNote(noteText, isValue): below the title, closePopOver() }.

import { clearActiveSecureFieldRegistration } from '../../../secureInput/secureInputActiveFieldRegistry.js'

export function renderSetValuePopOver(rootElement, { titleText, hasOkButton }, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  // The keyboard of a text field would stay on top.
  clearActiveSecureFieldRegistration()

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const popOverElement = appendElement(rootElement, 'div', 'bt-set-value-pop-over bt-pop-up')
  const sheetElement = appendElement(popOverElement, 'div', 'bt-set-value-pop-over-sheet bt-pop-up-card')
  const contentElement = appendElement(sheetElement, 'div', 'bt-scrolling-content')
  sheetElement.setAttribute('role', 'dialog')
  sheetElement.setAttribute('aria-modal', 'true')
  sheetElement.setAttribute('aria-label', titleText)
  sheetElement.tabIndex = -1
  appendElement(contentElement, 'h2', 'bt-set-value-pop-over-title', titleText)
  const noteElement = appendElement(contentElement, 'p', 'bt-set-value-pop-over-note', '')
  noteElement.setAttribute('role', 'status')
  const bodyElement = appendElement(contentElement, 'div', '')
  const lastRow = appendElement(sheetElement, 'div', 'bt-set-value-pop-over-last-row bt-fixed-bottom-action-bar')

  function closePopOver() {
    ownerDocument.removeEventListener('keydown', closeOnEscape)
    popOverElement.remove()
    eventCallbacks.onClosed()
  }
  function closeOnEscape(keyEvent) {
    if (!popOverElement.isConnected) ownerDocument.removeEventListener('keydown', closeOnEscape)
    else if (keyEvent.key === 'Escape') closePopOver()
  }
  ownerDocument.addEventListener('keydown', closeOnEscape)
  popOverElement.addEventListener('click', function closeOnTapBeside(clickEvent) {
    if (clickEvent.target === popOverElement) closePopOver()
  })
  appendElement(lastRow, 'button', 'bt-set-value-pop-over-button', 'Cancel').addEventListener('click', closePopOver)
  if (hasOkButton) {
    appendElement(lastRow, 'button', 'bt-set-value-pop-over-button bt-set-value-pop-over-button--main', 'OK')
      .addEventListener('click', () => eventCallbacks.onAccepted())
  }
  sheetElement.focus({ preventScroll: true })

  return {
    bodyElement,
    showNote(noteText, isValue) {
      noteElement.textContent = noteText
      noteElement.classList.toggle('bt-set-value-pop-over-note--value', Boolean(isValue))
    },
    closePopOver
  }
}
