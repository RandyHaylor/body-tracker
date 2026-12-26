import {
  getActiveSecureFieldRegistration,
  clearActiveSecureFieldRegistration,
  subscribeToActiveSecureFieldChanges
} from './secureInputActiveFieldRegistry.js'
import { appendCharacterToActiveSecureField } from './appendCharacterToActiveSecureField.js'
import { deleteLastCharacterFromActiveSecureField } from './deleteLastCharacterFromActiveSecureField.js'

// Layouts ported byte-for-byte from v1 SecureKeyboard.vue lines 7-23.
const KEYBOARDS = {
  letters: [
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm']
  ],
  numbers: [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['-', '/', ':', ';', '(', ')', '$', '&', '@', '"'],
    ['.', ',', '?', '!', "'"]
  ],
  specialCharacters: [
    ['[', ']', '{', '}', '#', '%', '^', '*', '+', '='],
    ['_', '\\', '|', '~', '<', '>', '€', '£', '¥', '•'],
    ['.', ',', '?', '!', "'"]
  ]
}

export function renderSecureOnScreenKeyboard(hostElement) {
  if (!hostElement) {
    throw new Error('renderSecureOnScreenKeyboard: hostElement is required')
  }

  const ownerDocument = hostElement.ownerDocument || globalThis.document
  let activeCharacterSetName = 'letters'
  let isShiftActive = false

  const keyboardRoot = ownerDocument.createElement('div')
  keyboardRoot.className = 'secure-keyboard'
  keyboardRoot.setAttribute('data-testid', 'secure-keyboard')
  keyboardRoot.style.display = 'none'
  hostElement.appendChild(keyboardRoot)

  // A flash of the border instead of a vibration. The same for every key, so it
  // never shows which one was pressed.
  keyboardRoot.addEventListener('pointerdown', function pulseKeyboard(event) {
    if (!event.target.closest('button')) return
    keyboardRoot.classList.remove('secure-keyboard--pulsing')
    // Reading the size makes the browser start the animation over.
    void keyboardRoot.offsetWidth
    keyboardRoot.classList.add('secure-keyboard--pulsing')
  })

  function computeActiveRows() {
    const baseRows = KEYBOARDS[activeCharacterSetName]
    if (activeCharacterSetName === 'letters' && isShiftActive) {
      return baseRows.map(row => row.map(char => char.toUpperCase()))
    }
    return baseRows
  }

  function computeLetterSymbolModeLabel() {
    return activeCharacterSetName === 'letters' ? '123' : 'ABC'
  }

  function computeSymbolSubsetToggleLabel() {
    if (activeCharacterSetName === 'numbers') return '#+='
    if (activeCharacterSetName === 'specialCharacters') return '123'
    return ''
  }

  function handlePressKey(character) {
    appendCharacterToActiveSecureField(character)
    if (isShiftActive) {
      isShiftActive = false
      rerenderKeyboard()
    }
  }

  function handlePressBackspace() {
    deleteLastCharacterFromActiveSecureField()
  }

  function handlePressSpace() {
    appendCharacterToActiveSecureField(' ')
  }

  function handleToggleShift() {
    isShiftActive = !isShiftActive
    rerenderKeyboard()
  }

  function handleToggleLetterSymbolMode() {
    activeCharacterSetName = activeCharacterSetName === 'letters' ? 'numbers' : 'letters'
    isShiftActive = false
    rerenderKeyboard()
  }

  function handleToggleSymbolSubset() {
    if (activeCharacterSetName === 'numbers') {
      activeCharacterSetName = 'specialCharacters'
    } else if (activeCharacterSetName === 'specialCharacters') {
      activeCharacterSetName = 'numbers'
    }
    rerenderKeyboard()
  }

  function handleHideKeyboard() {
    clearActiveSecureFieldRegistration()
  }

  function buildKeyButton(character) {
    const keyButton = ownerDocument.createElement('button')
    keyButton.type = 'button'
    keyButton.className = 'secure-keyboard-key'
    keyButton.textContent = character
    keyButton.addEventListener('click', () => handlePressKey(character))
    return keyButton
  }

  function buildRow3ActionButton(label, onClick, extraClass) {
    const actionButton = ownerDocument.createElement('button')
    actionButton.type = 'button'
    actionButton.className = 'secure-keyboard-row3-action'
    if (extraClass) actionButton.classList.add(extraClass)
    actionButton.textContent = label
    actionButton.addEventListener('click', onClick)
    return actionButton
  }

  function buildBottomActionButton(label, onClick) {
    const bottomButton = ownerDocument.createElement('button')
    bottomButton.type = 'button'
    bottomButton.className = 'secure-keyboard-action'
    bottomButton.textContent = label
    bottomButton.addEventListener('click', onClick)
    return bottomButton
  }

  function rerenderKeyboard() {
    keyboardRoot.replaceChildren()

    const rowsContainer = ownerDocument.createElement('div')
    rowsContainer.className = 'secure-keyboard-rows'

    const activeRows = computeActiveRows()
    activeRows.forEach((row, rowIndex) => {
      const rowElement = ownerDocument.createElement('div')
      rowElement.className = 'secure-keyboard-row'

      if (rowIndex === 2) {
        if (activeCharacterSetName === 'letters') {
          const shiftButton = buildRow3ActionButton('⬆', handleToggleShift, 'secure-keyboard-shift')
          if (isShiftActive) shiftButton.classList.add('secure-keyboard-action--shift-active')
          rowElement.appendChild(shiftButton)
        } else {
          rowElement.appendChild(buildRow3ActionButton(computeSymbolSubsetToggleLabel(), handleToggleSymbolSubset))
        }
      }

      for (const character of row) {
        rowElement.appendChild(buildKeyButton(character))
      }

      if (rowIndex === 2) {
        rowElement.appendChild(buildRow3ActionButton('⌫', handlePressBackspace))
      }

      rowsContainer.appendChild(rowElement)
    })

    keyboardRoot.appendChild(rowsContainer)

    const bottomRow = ownerDocument.createElement('div')
    bottomRow.className = 'secure-keyboard-bottom-row'
    bottomRow.appendChild(buildBottomActionButton(computeLetterSymbolModeLabel(), handleToggleLetterSymbolMode))

    const spaceButton = ownerDocument.createElement('button')
    spaceButton.type = 'button'
    spaceButton.className = 'secure-keyboard-space'
    spaceButton.textContent = 'space'
    spaceButton.addEventListener('click', handlePressSpace)
    bottomRow.appendChild(spaceButton)

    bottomRow.appendChild(buildBottomActionButton('▼', handleHideKeyboard))

    keyboardRoot.appendChild(bottomRow)
  }

  function applyVisibilityFromActiveField() {
    const isVisible = getActiveSecureFieldRegistration() !== null
    keyboardRoot.style.display = isVisible ? '' : 'none'
    if (isVisible) rerenderKeyboard()
  }

  const unsubscribe = subscribeToActiveSecureFieldChanges(applyVisibilityFromActiveField)
  applyVisibilityFromActiveField()

  return {
    rootElement: keyboardRoot,
    destroy() {
      unsubscribe()
      keyboardRoot.remove()
    }
  }
}
