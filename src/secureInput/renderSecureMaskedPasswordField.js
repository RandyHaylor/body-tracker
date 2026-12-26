import {
  setActiveSecureFieldRegistration,
  getActiveSecureFieldRegistration,
  subscribeToActiveSecureFieldChanges
} from './secureInputActiveFieldRegistry.js'

export function renderSecureMaskedPasswordField(hostElement, options = {}) {
  if (!hostElement) {
    throw new Error('renderSecureMaskedPasswordField: hostElement is required')
  }
  const placeholderText = options.placeholder || ''
  const ownerDocument = hostElement.ownerDocument || globalThis.document

  let bufferedContent = ''

  const fieldRoot = ownerDocument.createElement('div')
  fieldRoot.className = 'secure-password-field'
  fieldRoot.setAttribute('data-testid', 'secure-password-field')

  // NOTE: No copy/cut/contextmenu suppression and no extra user-select rules
  // beyond the v1 root-level `user-select: none` already in CSS. Per the
  // threat-model authorization, those defenses apply ONLY to the visible
  // text field; the masked field shows only bullets, so suppressing
  // selection there adds no security value.

  const focusOverlayButton = ownerDocument.createElement('button')
  focusOverlayButton.type = 'button'
  focusOverlayButton.className = 'secure-field-focus-overlay'
  fieldRoot.appendChild(focusOverlayButton)

  const contentSpan = ownerDocument.createElement('span')
  contentSpan.className = 'secure-password-field-content'
  fieldRoot.appendChild(contentSpan)

  const placeholderSpan = ownerDocument.createElement('span')
  placeholderSpan.className = 'secure-password-field-placeholder'
  placeholderSpan.textContent = placeholderText
  fieldRoot.appendChild(placeholderSpan)

  const clearButton = ownerDocument.createElement('span')
  clearButton.className = 'secure-field-clear'
  clearButton.textContent = '✕'
  fieldRoot.appendChild(clearButton)

  const fieldRegistration = {
    appendCharacter(character) {
      bufferedContent += character
      rerenderField()
    },
    deleteLastCharacter() {
      bufferedContent = bufferedContent.slice(0, -1)
      rerenderField()
    },
    clearBuffer() {
      bufferedContent = ''
      rerenderField()
    },
    readBufferedContent() {
      return bufferedContent
    }
  }

  function isThisFieldActive() {
    return getActiveSecureFieldRegistration() === fieldRegistration
  }

  function computeMaskedDisplay() {
    return '●'.repeat(bufferedContent.length)
  }

  function rerenderField() {
    const fieldIsActive = isThisFieldActive()
    const maskedDisplay = computeMaskedDisplay()
    contentSpan.replaceChildren()
    if (maskedDisplay || fieldIsActive) {
      placeholderSpan.style.display = 'none'
      contentSpan.style.display = ''
      contentSpan.appendChild(ownerDocument.createTextNode(maskedDisplay))
      if (fieldIsActive) {
        const cursorSpan = ownerDocument.createElement('span')
        cursorSpan.className = 'secure-field-cursor'
        contentSpan.appendChild(cursorSpan)
      }
    } else {
      placeholderSpan.style.display = ''
      contentSpan.style.display = 'none'
    }
    if (bufferedContent) {
      clearButton.classList.add('secure-field-clear--active')
    } else {
      clearButton.classList.remove('secure-field-clear--active')
    }
  }

  focusOverlayButton.addEventListener('click', () => {
    setActiveSecureFieldRegistration(fieldRegistration)
  })

  clearButton.addEventListener('click', (clickEvent) => {
    clickEvent.stopPropagation()
    fieldRegistration.clearBuffer()
  })

  const unsubscribe = subscribeToActiveSecureFieldChanges(rerenderField)
  rerenderField()
  hostElement.appendChild(fieldRoot)

  return {
    rootElement: fieldRoot,
    fieldRegistration,
    readBufferedContent() { return fieldRegistration.readBufferedContent() },
    clearBuffer() { fieldRegistration.clearBuffer() },
    destroy() {
      unsubscribe()
      fieldRoot.remove()
    }
  }
}
