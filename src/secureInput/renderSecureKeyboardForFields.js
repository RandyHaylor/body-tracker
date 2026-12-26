// Gives a screen the app's own keyboard for its secure fields. Without one
// nothing can be typed. It stays at the bottom of the screen while a field is
// active, and that field is kept in view above it.
//   secureFields: what renderSecureVisibleTextField or
//   renderSecureMaskedPasswordField returned.
// Returns a cleanup function.

import { renderSecureOnScreenKeyboard } from './renderSecureOnScreenKeyboard.js'
import { getActiveSecureFieldRegistration, subscribeToActiveSecureFieldChanges } from './secureInputActiveFieldRegistry.js'

export function renderSecureKeyboardForFields(parentElement, secureFields) {
  const keyboardHostElement = parentElement.ownerDocument.createElement('div')
  keyboardHostElement.className = 'secure-keyboard-host-at-bottom'
  parentElement.appendChild(keyboardHostElement)
  const keyboardInstance = renderSecureOnScreenKeyboard(keyboardHostElement)
  const unsubscribeFromFieldChanges = subscribeToActiveSecureFieldChanges(function keepActiveFieldInView() {
    const activeField = secureFields.find((oneField) => oneField.fieldRegistration === getActiveSecureFieldRegistration())
    if (activeField && typeof activeField.rootElement.scrollIntoView === 'function') activeField.rootElement.scrollIntoView({ block: 'center' })
  })
  return function cleanupSecureKeyboardForFields() {
    unsubscribeFromFieldChanges()
    keyboardInstance.destroy()
    keyboardHostElement.remove()
  }
}
