// The pop-up with the keyboard settings, behind the gear on the keyboard and on a
// normal text field. On the page's body, so nothing cuts it off; who opens it
// also closes it.
//
// Signature: renderSecureKeyboardSettings(ownerDocument, { onCloseRequested() })
// Returns a function that removes it.

import { renderSecureKeyboardSwitches } from './renderSecureKeyboardSwitches.js'

export function renderSecureKeyboardSettings(ownerDocument, eventCallbacks) {
  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const popUpElement = appendElement(ownerDocument.body, 'div', 'secure-keyboard-settings')
  popUpElement.setAttribute('role', 'dialog')
  popUpElement.setAttribute('aria-label', 'Keyboard settings')
  const panelElement = appendElement(popUpElement, 'div', 'secure-keyboard-settings-panel')
  appendElement(panelElement, 'h2', 'secure-keyboard-settings-title', 'Keyboard settings')

  const cleanupSwitches = renderSecureKeyboardSwitches(panelElement, popUpElement)

  const doneButton = appendElement(panelElement, 'button', 'secure-keyboard-settings-done bt-themed-back-button', 'Done')
  doneButton.addEventListener('click', () => eventCallbacks.onCloseRequested())
  doneButton.focus()

  return function removeSecureKeyboardSettings() {
    cleanupSwitches()
    popUpElement.remove()
  }
}
