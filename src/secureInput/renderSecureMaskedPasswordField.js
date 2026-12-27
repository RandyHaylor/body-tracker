// A field that shows a dot for each character typed on the app's own keyboard.
// Signature: renderSecureMaskedPasswordField(hostElement, options), options:
//   { placeholder, isPasscode, onContentChanged() }
//   isPasscode: true for the app's passcode. It then always uses the secure
//               keyboard, whatever the user has set.
// See renderSwitchableField.js for the rest and for what is returned.
//
// NOTE: No copy/cut/contextmenu suppression beyond the `user-select: none` in
// CSS. Per the threat-model authorization, those defenses apply ONLY to the
// visible text field; this one shows only bullets.

import { renderSwitchableField } from './renderSwitchableField.js'

export function renderSecureMaskedPasswordField(hostElement, options = {}) {
  if (!hostElement) {
    throw new Error('renderSecureMaskedPasswordField: hostElement is required')
  }
  return renderSwitchableField(hostElement, { ...options, className: 'secure-password-field', isMasked: true })
}
