import {
  getActiveSecureFieldRegistration,
  clearActiveSecureFieldRegistration,
  subscribeToActiveSecureFieldChanges
} from './secureInputActiveFieldRegistry.js'
import { appendCharacterToActiveSecureField } from './appendCharacterToActiveSecureField.js'
import { createPictureKeys } from './createPictureKeys.js'
import { deleteLastCharacterFromActiveSecureField } from './deleteLastCharacterFromActiveSecureField.js'
import { renderSecureKeyboardSettings } from './renderSecureKeyboardSettings.js'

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
  let removeSettings = null

  const keyboardRoot = ownerDocument.createElement('div')
  keyboardRoot.className = 'secure-keyboard'
  keyboardRoot.setAttribute('data-testid', 'secure-keyboard')
  keyboardRoot.style.display = 'none'
  hostElement.appendChild(keyboardRoot)

  const pictureKeys = createPictureKeys(keyboardRoot, handlePressKey)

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
    if (isShiftActive) handleToggleShift()
  }

  function handlePressBackspace() {
    deleteLastCharacterFromActiveSecureField()
  }

  function handlePressSpace() {
    appendCharacterToActiveSecureField(' ')
  }

  function handleToggleShift() {
    isShiftActive = !isShiftActive
    pictureKeys.changeCharacters((character) => (isShiftActive ? character.toUpperCase() : character.toLowerCase()))
    showShiftState(keyboardRoot.querySelector('.secure-keyboard-shift'))
  }

  function showShiftState(shiftButton) {
    shiftButton.setAttribute('aria-pressed', String(isShiftActive))
    shiftButton.classList.toggle('secure-keyboard-action--shift-active', isShiftActive)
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

  function buildActionButton(className, labelText, spokenName, handlePress) {
    const actionButton = ownerDocument.createElement('button')
    actionButton.type = 'button'
    actionButton.className = className
    actionButton.textContent = labelText
    actionButton.setAttribute('aria-label', spokenName)
    actionButton.addEventListener('click', handlePress)
    return actionButton
  }

  function closeSettings() {
    if (removeSettings) removeSettings()
    removeSettings = null
  }

  function handleOpenSettings() {
    closeSettings()
    removeSettings = renderSecureKeyboardSettings(ownerDocument, { onCloseRequested: closeSettings })
  }

  function buildFirstKeyOfThirdRow() {
    if (activeCharacterSetName !== 'letters') {
      return buildActionButton('secure-keyboard-row3-action', computeSymbolSubsetToggleLabel(), 'More symbols', handleToggleSymbolSubset)
    }
    const shiftButton = buildActionButton('secure-keyboard-row3-action secure-keyboard-shift', '⬆', 'Shift', handleToggleShift)
    showShiftState(shiftButton)
    return shiftButton
  }

  // Builds all keys anew, with new names. Shift gives new names too, but to the
  // keys that are there, so a screen reader keeps its place.
  function rerenderKeyboard() {
    pictureKeys.forgetKeys()
    const rowsContainer = ownerDocument.createElement('div')
    rowsContainer.className = 'secure-keyboard-rows'
    computeActiveRows().forEach((row, rowIndex) => {
      const rowElement = ownerDocument.createElement('div')
      rowElement.className = 'secure-keyboard-row'
      if (rowIndex === 2) rowElement.appendChild(buildFirstKeyOfThirdRow())
      for (const character of row) rowElement.appendChild(pictureKeys.buildKey(character, 'secure-keyboard-key'))
      if (rowIndex === 2) rowElement.appendChild(buildActionButton('secure-keyboard-row3-action', '⌫', 'Delete', handlePressBackspace))
      rowsContainer.appendChild(rowElement)
    })

    const bottomRow = ownerDocument.createElement('div')
    bottomRow.className = 'secure-keyboard-bottom-row'
    bottomRow.append(
      buildActionButton(
        'secure-keyboard-action secure-keyboard-mode', computeLetterSymbolModeLabel(),
        activeCharacterSetName === 'letters' ? 'Numbers and symbols' : 'Letters', handleToggleLetterSymbolMode
      ),
      buildActionButton('secure-keyboard-space', 'space', 'Space', handlePressSpace),
      buildActionButton('secure-keyboard-action secure-keyboard-gear', '⚙\uFE0E', 'Keyboard settings', handleOpenSettings),
      buildActionButton('secure-keyboard-action', '▼', 'Hide keyboard', handleHideKeyboard)
    )
    keyboardRoot.replaceChildren(rowsContainer, bottomRow)
    pictureKeys.paintKeys()
  }

  function applyVisibilityFromActiveField() {
    const isVisible = getActiveSecureFieldRegistration() !== null
    keyboardRoot.style.display = isVisible ? '' : 'none'
    if (isVisible) rerenderKeyboard()
    else {
      closeSettings()
      pictureKeys.forgetKeys()
      keyboardRoot.replaceChildren()
    }
  }

  const unsubscribe = subscribeToActiveSecureFieldChanges(applyVisibilityFromActiveField)
  applyVisibilityFromActiveField()

  return {
    rootElement: keyboardRoot,
    destroy() {
      unsubscribe()
      closeSettings()
      pictureKeys.destroy()
      keyboardRoot.remove()
    }
  }
}
