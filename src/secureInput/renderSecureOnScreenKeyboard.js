import {
  getActiveSecureFieldRegistration,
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
  hostElement.classList.add('secure-keyboard-host')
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
    pictureKeys.forgetKeys()
    keyboardRoot.querySelector('.secure-keyboard-rows').replaceWith(buildRows())
    showLayoutOnModeKey(keyboardRoot.querySelector('.secure-keyboard-mode'))
    pictureKeys.paintKeys()
  }

  function showLayoutOnModeKey(modeButton) {
    modeButton.textContent = computeLetterSymbolModeLabel()
    modeButton.setAttribute('aria-label', activeCharacterSetName === 'letters' ? 'Numbers and symbols' : 'Letters')
  }

  // Both layouts of numbers and symbols have the same keys in the same places.
  function handleToggleSymbolSubset(clickEvent) {
    activeCharacterSetName = activeCharacterSetName === 'numbers' ? 'specialCharacters' : 'numbers'
    const shownCharacters = KEYBOARDS[activeCharacterSetName].flat()
    pictureKeys.changeCharacters((formerCharacter, keyIndex) => shownCharacters[keyIndex])
    clickEvent.currentTarget.textContent = computeSymbolSubsetToggleLabel()
    clickEvent.currentTarget.setAttribute('aria-label', activeCharacterSetName === 'numbers' ? 'More symbols' : 'Numbers and symbols')
  }

  // What it does belongs to the field: see renderSwitchableField.js.
  function handlePressReturn() {
    getActiveSecureFieldRegistration()?.pressReturn()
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

  // Keys get new names whenever others are shown. A key that was pressed always
  // stays, so a screen reader keeps its place.
  function buildRows() {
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
    return rowsContainer
  }

  function buildKeyboard() {
    pictureKeys.forgetKeys()
    const modeButton = buildActionButton('secure-keyboard-action secure-keyboard-mode', '', '', handleToggleLetterSymbolMode)
    showLayoutOnModeKey(modeButton)
    const bottomRow = ownerDocument.createElement('div')
    bottomRow.className = 'secure-keyboard-bottom-row'
    bottomRow.append(
      buildActionButton('secure-keyboard-action secure-keyboard-gear', '⚙\uFE0E', 'Keyboard settings', handleOpenSettings),
      modeButton,
      buildActionButton('secure-keyboard-space', 'space', 'Space', handlePressSpace),
      buildActionButton('secure-keyboard-action secure-keyboard-return', '↵', 'Return', handlePressReturn)
    )
    keyboardRoot.replaceChildren(buildRows(), bottomRow)
    pictureKeys.paintKeys()
  }

  function applyVisibilityFromActiveField() {
    const isVisible = getActiveSecureFieldRegistration() !== null
    keyboardRoot.style.display = isVisible ? '' : 'none'
    if (isVisible) buildKeyboard()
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
