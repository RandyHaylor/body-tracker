// A text field that shows what is typed on the app's own keyboard.
// Signature: renderSecureVisibleTextField(hostElement, options), options:
//   { placeholder, placeholderForPasting, fontFamily, fontSize, allowsLineBreaks,
//     onContentChanged(), onReturnPressed() }
// See renderSwitchableField.js for the rest and for what is returned.

import { renderSwitchableField } from './renderSwitchableField.js'

export function renderSecureVisibleTextField(hostElement, options = {}) {
  if (!hostElement) {
    throw new Error('renderSecureVisibleTextField: hostElement is required')
  }
  const field = renderSwitchableField(hostElement, { ...options, className: 'secure-text-field', isMasked: false })
  const fieldRoot = field.rootElement
  fieldRoot.style.fontFamily = options.fontFamily || 'inherit'
  fieldRoot.style.fontSize = options.fontSize || '1.125rem'

  // AUTHORIZED: Per the threat-model and explicit user instruction in the
  // planning phase, the visible-text variant of the secure field must
  // additionally suppress text selection and clipboard exfiltration. This is
  // applied here -- and ONLY here, NOT on the masked password field, since
  // the password field already shows only bullets so selecting them yields
  // no useful plaintext. See docs/secure-input/threat-model-and-defense-mechanisms.md
  // section "v2-authorized addition".
  fieldRoot.style.userSelect = 'none'
  fieldRoot.style.webkitUserSelect = 'none'
  fieldRoot.oncopy = (e) => e.preventDefault()
  fieldRoot.oncut = (e) => e.preventDefault()
  // A normal text field keeps its menu: Paste is in it.
  fieldRoot.oncontextmenu = (e) => { if (!e.target.closest('.secure-native-field')) e.preventDefault() }
  return field
}
