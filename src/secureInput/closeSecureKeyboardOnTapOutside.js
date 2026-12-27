// Registers a single document-level pointerdown listener that, when the user
// taps anywhere outside the on-screen secure keyboard and outside any
// registered secure field root, clears the active secure field registration.
// Tapping on the keyboard itself or on a secure field root does NOT clear --
// those have their own click handlers (key-press, focus-swap, hide button,
// clear button) which continue to work.

import { clearActiveSecureFieldRegistration } from './secureInputActiveFieldRegistry.js'

const SELECTOR_OF_KEYBOARD_AND_SECURE_FIELD_ROOTS = '.secure-keyboard, .secure-keyboard-settings, .secure-password-field, .secure-text-field'
// Closing the keyboard moves the page. If that happened while the finger goes
// down on one of these, the tap would miss it; the click closes it instead.
const SELECTOR_OF_ELEMENTS_CLOSING_WITH_THEIR_CLICK = 'button, select, label, input, a'

export function closeSecureKeyboardOnTapOutsideKeyboardAndSecureFields(documentRoot) {
  function handleDocumentPointerDown(pointerDownEvent) {
    const eventTargetElement = pointerDownEvent.target
    if (!eventTargetElement || typeof eventTargetElement.closest !== 'function') return
    const isInsideKeyboardOrSecureField = eventTargetElement.closest(SELECTOR_OF_KEYBOARD_AND_SECURE_FIELD_ROOTS) !== null
    if (isInsideKeyboardOrSecureField) return
    if (pointerDownEvent.type === 'pointerdown' && eventTargetElement.closest(SELECTOR_OF_ELEMENTS_CLOSING_WITH_THEIR_CLICK)) return
    clearActiveSecureFieldRegistration()
  }
  documentRoot.addEventListener('pointerdown', handleDocumentPointerDown, true)
  // Belt-and-suspenders: some touch + mobile-browser combos drop the
  // capture-phase pointerdown that some other handler synthesises. Listening
  // for `click` as well covers those cases without doubling up on the typical
  // path (tapping a field already returned early via the closest() check).
  documentRoot.addEventListener('click', handleDocumentPointerDown, true)
  return function unsubscribeCloseSecureKeyboardOnTapOutside() {
    documentRoot.removeEventListener('pointerdown', handleDocumentPointerDown, true)
    documentRoot.removeEventListener('click', handleDocumentPointerDown, true)
  }
}
