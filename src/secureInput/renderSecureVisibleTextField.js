import {
  setActiveSecureFieldRegistration,
  getActiveSecureFieldRegistration,
  subscribeToActiveSecureFieldChanges
} from './secureInputActiveFieldRegistry.js'

export function renderSecureVisibleTextField(hostElement, options = {}) {
  if (!hostElement) {
    throw new Error('renderSecureVisibleTextField: hostElement is required')
  }
  const placeholderText = options.placeholder || ''
  const fontFamily = options.fontFamily || 'inherit'
  const fontSize = options.fontSize || '1.125rem'
  const ownerDocument = hostElement.ownerDocument || globalThis.document

  let bufferedContent = ''

  const fieldRoot = ownerDocument.createElement('div')
  fieldRoot.className = 'secure-text-field'
  fieldRoot.setAttribute('data-testid', 'secure-text-field')
  fieldRoot.style.fontFamily = fontFamily
  fieldRoot.style.fontSize = fontSize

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
  fieldRoot.oncontextmenu = (e) => e.preventDefault()

  const focusOverlayButton = ownerDocument.createElement('button')
  focusOverlayButton.type = 'button'
  focusOverlayButton.className = 'secure-field-focus-overlay'
  fieldRoot.appendChild(focusOverlayButton)

  const contentSpan = ownerDocument.createElement('span')
  contentSpan.className = 'secure-text-field-content'
  fieldRoot.appendChild(contentSpan)

  const placeholderSpan = ownerDocument.createElement('span')
  placeholderSpan.className = 'secure-text-field-placeholder'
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

  function rerenderField() {
    const fieldIsActive = isThisFieldActive()
    contentSpan.replaceChildren()
    if (bufferedContent || fieldIsActive) {
      placeholderSpan.style.display = 'none'
      contentSpan.style.display = ''
      contentSpan.appendChild(ownerDocument.createTextNode(bufferedContent))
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
