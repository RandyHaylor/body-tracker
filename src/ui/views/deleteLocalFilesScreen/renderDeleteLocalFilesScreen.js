// Hard-confirm deletion of all locally stored user data. Mirrors v1
// DeleteLocalFilesScreen.vue: the confirm button stays disabled until the
// user types "delete" (case-insensitive). The typed confirmation MUST flow
// through the secure-input subsystem -- per the project's hard rule that no
// native typed-text inputs may live inside views. We render an in-flow
// secure on-screen keyboard below the screen content so the user has
// somewhere to type from.
//
// On confirm: invoke wipeAllLocallyStoredUserData and then
// eventCallbacks.onDeletionCompleted. On back: eventCallbacks.onCancelled.

import { renderSecureOnScreenKeyboard } from '../../../secureInput/renderSecureOnScreenKeyboard.js'
import { renderSecureVisibleTextField } from '../../../secureInput/renderSecureVisibleTextField.js'
import { wipeAllLocallyStoredUserData } from '../../../persistence/wipeAllLocallyStoredUserData.js'

const SCREEN_HEADING_TEXT = 'Delete Local Files'
const WARNING_TEXT =
  '⚠️ This will permanently delete all profile data stored on this device.'
const INSTRUCTION_LEADING_TEXT = "To confirm, type "
const INSTRUCTION_KEYWORD_TEXT = 'delete'
const INSTRUCTION_TRAILING_TEXT = ' below:'
const FIELD_PLACEHOLDER_TEXT = "Type 'delete' to confirm"
const CONFIRM_BUTTON_LABEL_TEXT = 'Delete Local Files'
const BACK_BUTTON_LABEL_TEXT = 'Back'
const REQUIRED_CONFIRMATION_KEYWORD_LOWER = 'delete'

export function renderDeleteLocalFilesScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const callbacksToUse = eventCallbacks || {}
  rootElement.replaceChildren()
  rootElement.classList.add('bt-delete-local-files-screen-shell')

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-delete-local-files-screen-container'
  rootElement.appendChild(screenContainer)

  const headingElement = ownerDocument.createElement('h2')
  headingElement.className = 'bt-delete-local-files-screen-heading'
  headingElement.textContent = SCREEN_HEADING_TEXT
  screenContainer.appendChild(headingElement)

  const deleteBlockElement = ownerDocument.createElement('div')
  deleteBlockElement.className = 'bt-delete-local-files-screen-delete-block'
  screenContainer.appendChild(deleteBlockElement)

  const warningElement = ownerDocument.createElement('p')
  warningElement.className = 'bt-delete-local-files-screen-warning'
  warningElement.textContent = WARNING_TEXT
  deleteBlockElement.appendChild(warningElement)

  const instructionElement = ownerDocument.createElement('p')
  instructionElement.className = 'bt-delete-local-files-screen-instruction'
  instructionElement.appendChild(ownerDocument.createTextNode(INSTRUCTION_LEADING_TEXT))
  const instructionKeywordElement = ownerDocument.createElement('strong')
  instructionKeywordElement.textContent = INSTRUCTION_KEYWORD_TEXT
  instructionElement.appendChild(instructionKeywordElement)
  instructionElement.appendChild(ownerDocument.createTextNode(INSTRUCTION_TRAILING_TEXT))
  deleteBlockElement.appendChild(instructionElement)

  const confirmationFieldHostElement = ownerDocument.createElement('div')
  confirmationFieldHostElement.className = 'bt-delete-local-files-screen-field-host'
  deleteBlockElement.appendChild(confirmationFieldHostElement)
  const confirmationField = renderSecureVisibleTextField(confirmationFieldHostElement, {
    placeholder: FIELD_PLACEHOLDER_TEXT
  })

  const confirmButtonElement = ownerDocument.createElement('button')
  confirmButtonElement.type = 'button'
  confirmButtonElement.className = 'bt-delete-local-files-screen-confirm-button'
  confirmButtonElement.textContent = CONFIRM_BUTTON_LABEL_TEXT
  confirmButtonElement.disabled = true
  deleteBlockElement.appendChild(confirmButtonElement)

  const actionButtonsRowElement = ownerDocument.createElement('div')
  actionButtonsRowElement.className = 'bt-delete-local-files-screen-action-buttons bt-fixed-bottom-action-bar'
  screenContainer.appendChild(actionButtonsRowElement)

  const backButtonElement = ownerDocument.createElement('button')
  backButtonElement.type = 'button'
  backButtonElement.className = 'bt-delete-local-files-screen-back-button bt-themed-back-button'
  backButtonElement.textContent = BACK_BUTTON_LABEL_TEXT
  actionButtonsRowElement.appendChild(backButtonElement)

  const keyboardHostElement = ownerDocument.createElement('div')
  keyboardHostElement.className = 'bt-delete-local-files-screen-keyboard-host'
  rootElement.appendChild(keyboardHostElement)
  const keyboardInstance = renderSecureOnScreenKeyboard(keyboardHostElement)

  function recomputeConfirmButtonEnabledState() {
    const typedTextValue = confirmationField.readBufferedContent()
    const isMatch = typedTextValue.toLowerCase() === REQUIRED_CONFIRMATION_KEYWORD_LOWER
    confirmButtonElement.disabled = !isMatch
  }

  // Wrap the field registration so we get notified on every typed character
  // and can re-evaluate the button state. Same pattern as PasscodeCreationScreen.
  const originalAppendCharacter = confirmationField.fieldRegistration.appendCharacter
  const originalDeleteLastCharacter = confirmationField.fieldRegistration.deleteLastCharacter
  const originalClearBuffer = confirmationField.fieldRegistration.clearBuffer
  confirmationField.fieldRegistration.appendCharacter = function appendCharacterWithRevalidation(character) {
    originalAppendCharacter.call(confirmationField.fieldRegistration, character)
    recomputeConfirmButtonEnabledState()
  }
  confirmationField.fieldRegistration.deleteLastCharacter = function deleteLastCharacterWithRevalidation() {
    originalDeleteLastCharacter.call(confirmationField.fieldRegistration)
    recomputeConfirmButtonEnabledState()
  }
  confirmationField.fieldRegistration.clearBuffer = function clearBufferWithRevalidation() {
    originalClearBuffer.call(confirmationField.fieldRegistration)
    recomputeConfirmButtonEnabledState()
  }

  async function handleConfirmButtonClick() {
    if (confirmButtonElement.disabled) return
    confirmButtonElement.disabled = true
    await wipeAllLocallyStoredUserData()
    if (typeof callbacksToUse.onDeletionCompleted === 'function') callbacksToUse.onDeletionCompleted()
  }
  function handleBackButtonClick() {
    if (typeof callbacksToUse.onCancelled === 'function') callbacksToUse.onCancelled()
  }
  confirmButtonElement.addEventListener('click', handleConfirmButtonClick)
  backButtonElement.addEventListener('click', handleBackButtonClick)

  return function cleanupDeleteLocalFilesScreen() {
    confirmButtonElement.removeEventListener('click', handleConfirmButtonClick)
    backButtonElement.removeEventListener('click', handleBackButtonClick)
    confirmationField.destroy()
    keyboardInstance.destroy()
    keyboardHostElement.remove()
    rootElement.classList.remove('bt-delete-local-files-screen-shell')
    rootElement.replaceChildren()
  }
}
