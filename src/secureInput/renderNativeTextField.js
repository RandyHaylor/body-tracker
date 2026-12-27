// The only file that may make a native text field (checked by
// tools/enforceNoNativeInputElementsInUiSource.js). Used only after the user
// turned the secure keyboard off, and never for a passcode.
// Pasting works; copying, cutting and dragging text out do not.
//
// Signature: renderNativeTextField(parentElement, { placeholder, isMasked }, { onTextChanged(text), onFocused() })
//   isMasked: shown as dots
// Returns { showText(text), focus() }.

export function renderNativeTextField(parentElement, { placeholder, isMasked }, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const fieldElement = ownerDocument.createElement(isMasked ? 'input' : 'textarea')
  fieldElement.className = 'secure-native-field'
  if (isMasked) {
    // A field of the type "password" makes browsers offer to save the password.
    const canShowDots = Boolean(ownerDocument.defaultView.CSS?.supports?.('-webkit-text-security', 'disc'))
    fieldElement.type = canShowDots ? 'text' : 'password'
    if (canShowDots) fieldElement.classList.add('secure-native-field--dots')
  } else fieldElement.rows = 1
  fieldElement.placeholder = placeholder
  fieldElement.setAttribute('aria-label', placeholder || 'Text')
  // Asks browsers and password managers not to keep, fill in or look up
  // anything. They may ignore it.
  for (const [attributeName, attributeValue] of Object.entries({
    autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false',
    'data-1p-ignore': '', 'data-lpignore': 'true', 'data-bwignore': 'true', 'data-form-type': 'other'
  })) fieldElement.setAttribute(attributeName, attributeValue)
  parentElement.appendChild(fieldElement)

  function fitHeightToText() {
    if (isMasked) return
    fieldElement.style.height = 'auto'
    if (fieldElement.scrollHeight) fieldElement.style.height = fieldElement.scrollHeight + 'px'
  }
  // A turned phone breaks the lines elsewhere.
  const { ResizeObserver } = ownerDocument.defaultView
  if (ResizeObserver) {
    let fittedWidth = 0
    new ResizeObserver(function fitToNewWidth() {
      if (fieldElement.clientWidth === fittedWidth) return
      fittedWidth = fieldElement.clientWidth
      fitHeightToText()
    }).observe(fieldElement)
  }
  fieldElement.addEventListener('input', function readField() {
    // One line of text that wraps, like the secure field.
    if (/[\r\n]/.test(fieldElement.value)) {
      const cursorPosition = fieldElement.selectionStart
      fieldElement.value = fieldElement.value.replace(/\r\n|\r|\n/g, ' ')
      fieldElement.setSelectionRange(cursorPosition, cursorPosition)
    }
    fitHeightToText()
    eventCallbacks.onTextChanged(fieldElement.value)
  })
  fieldElement.addEventListener('keydown', function ignoreEnter(keyEvent) {
    // While a character is being composed, Enter confirms it.
    if (keyEvent.key === 'Enter' && !keyEvent.isComposing) keyEvent.preventDefault()
  })
  for (const eventName of ['copy', 'cut', 'dragstart']) {
    fieldElement.addEventListener(eventName, (blockedEvent) => blockedEvent.preventDefault())
  }
  fieldElement.addEventListener('focus', () => eventCallbacks.onFocused())

  return {
    showText(text) {
      if (fieldElement.value === text) return
      fieldElement.value = text
      fitHeightToText()
    },
    focus() { fieldElement.focus() }
  }
}
