// Brings an element into view whenever its field gets the keyboard, which takes
// half of a small screen. The element is the field, or a card with the field and
// the button that belongs to it. Call it after the keyboard is on the screen.
//   secureField: what renderSecureVisibleTextField or
//   renderSecureMaskedPasswordField returned.
// Returns a function that ends it.

import { getActiveSecureFieldRegistration, subscribeToActiveSecureFieldChanges } from './secureInputActiveFieldRegistry.js'

export function keepElementInViewWhileTyping(secureField, elementToShow) {
  return subscribeToActiveSecureFieldChanges(function showElementOfActiveField() {
    const fieldIsActive = getActiveSecureFieldRegistration() === secureField.fieldRegistration
    if (fieldIsActive && typeof elementToShow.scrollIntoView === 'function') elementToShow.scrollIntoView({ block: 'nearest' })
  })
}
