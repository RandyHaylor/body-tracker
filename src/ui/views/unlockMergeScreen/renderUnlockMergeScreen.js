// Renders the Unlock Merging Data screen. Mirrors v1
// src/components/UnlockMergeScreen.vue verbatim:
//   - Header: "Unlock Merging Data"
//   - One masked password field (the user MUST re-enter their passcode;
//     never falls back to getEncryptedUserDataSessionPasscode — see
//     docs/future-work/unlock-merge-with-passcode-and-conflict-handling.md).
//   - Submit ("Unlock") and Cancel buttons.
// On submit, calls unlockAndMergeStashedIncomingEncryptedUserDataBlobUsingPasscode
// with the freshly-typed passcode and forwards its report to
// onMergeCompleted. On cancel, calls onCancelled.
//
// View-render-function pattern: returns a cleanup function that detaches
// every listener and child the view created.

import { renderSecureOnScreenKeyboard } from '../../../secureInput/renderSecureOnScreenKeyboard.js'
import { renderSecureMaskedPasswordField } from '../../../secureInput/renderSecureMaskedPasswordField.js'
import { unlockAndMergeStashedIncomingEncryptedUserDataBlobUsingPasscode } from '../../../persistence/unlockAndMergeStashedIncomingEncryptedUserDataBlobUsingPasscode.js'
import { logProblem } from '../../../logging/logProblem.js'

const SCREEN_HEADER_TEXT = 'Unlock Merging Data'
const SUBMIT_BUTTON_LABEL_TEXT = 'Unlock'
const CANCEL_BUTTON_LABEL_TEXT = 'Cancel'
const PASSCODE_FIELD_PLACEHOLDER_TEXT = 'Enter passcode'

export function renderUnlockMergeScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-unlock-merge-screen-shell')

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-unlock-merge-screen-container bt-scrolling-content'
  rootElement.appendChild(screenContainer)

  const screenHeaderElement = ownerDocument.createElement('h2')
  screenHeaderElement.className = 'bt-unlock-merge-screen-header'
  screenHeaderElement.textContent = SCREEN_HEADER_TEXT
  screenContainer.appendChild(screenHeaderElement)

  const passcodeFieldHostElement = ownerDocument.createElement('div')
  passcodeFieldHostElement.className = 'bt-unlock-merge-screen-field-host'
  screenContainer.appendChild(passcodeFieldHostElement)

  const passcodeFieldInterface = renderSecureMaskedPasswordField(passcodeFieldHostElement, {
    placeholder: PASSCODE_FIELD_PLACEHOLDER_TEXT
  })

  const errorMessageElement = ownerDocument.createElement('p')
  errorMessageElement.className = 'bt-unlock-merge-screen-error-message'
  errorMessageElement.style.display = 'none'
  screenContainer.appendChild(errorMessageElement)

  const submitButtonElement = ownerDocument.createElement('button')
  submitButtonElement.type = 'button'
  submitButtonElement.className = 'bt-unlock-merge-screen-submit-button'
  submitButtonElement.textContent = SUBMIT_BUTTON_LABEL_TEXT
  submitButtonElement.disabled = true
  screenContainer.appendChild(submitButtonElement)

  const fixedActionBarRegionElement = ownerDocument.createElement('div')
  fixedActionBarRegionElement.className = 'bt-unlock-merge-screen-fixed-action-bar-region bt-fixed-bottom-action-bar'
  rootElement.appendChild(fixedActionBarRegionElement)

  const cancelButtonElement = ownerDocument.createElement('button')
  cancelButtonElement.type = 'button'
  cancelButtonElement.className = 'bt-unlock-merge-screen-cancel-button bt-themed-back-button'
  cancelButtonElement.textContent = CANCEL_BUTTON_LABEL_TEXT
  fixedActionBarRegionElement.appendChild(cancelButtonElement)

  const keyboardHostElement = ownerDocument.createElement('div')
  keyboardHostElement.className = 'bt-unlock-merge-screen-keyboard-host'
  rootElement.appendChild(keyboardHostElement)
  const keyboardInstance = renderSecureOnScreenKeyboard(keyboardHostElement)

  function recomputeSubmitEnabledState() {
    const passcodeText = passcodeFieldInterface.readBufferedContent()
    submitButtonElement.disabled = passcodeText.length === 0
  }

  // Wrap the field registration so any character append/delete/clear
  // triggers re-evaluation of the submit button's enabled state.
  const originalAppend = passcodeFieldInterface.fieldRegistration.appendCharacter
  const originalDelete = passcodeFieldInterface.fieldRegistration.deleteLastCharacter
  const originalClear = passcodeFieldInterface.fieldRegistration.clearBuffer
  passcodeFieldInterface.fieldRegistration.appendCharacter = function appendCharacterWithRevalidation(character) {
    originalAppend.call(passcodeFieldInterface.fieldRegistration, character)
    recomputeSubmitEnabledState()
  }
  passcodeFieldInterface.fieldRegistration.deleteLastCharacter = function deleteLastCharacterWithRevalidation() {
    originalDelete.call(passcodeFieldInterface.fieldRegistration)
    recomputeSubmitEnabledState()
  }
  passcodeFieldInterface.fieldRegistration.clearBuffer = function clearBufferWithRevalidation() {
    originalClear.call(passcodeFieldInterface.fieldRegistration)
    recomputeSubmitEnabledState()
  }

  async function handleSubmitButtonClick() {
    const enteredPasscode = passcodeFieldInterface.readBufferedContent()
    if (enteredPasscode.length === 0) return
    submitButtonElement.disabled = true
    errorMessageElement.style.display = 'none'
    try {
      const mergeReport = await unlockAndMergeStashedIncomingEncryptedUserDataBlobUsingPasscode(enteredPasscode)
      passcodeFieldInterface.clearBuffer()
      if (eventCallbacks && typeof eventCallbacks.onMergeCompleted === 'function') {
        eventCallbacks.onMergeCompleted(mergeReport)
      }
    } catch (decryptionError) {
      logProblem('Merging the older backup failed', decryptionError)
      errorMessageElement.textContent = decryptionError && decryptionError.code === 'WRONG_PIN'
        ? 'Incorrect passcode. Please try again.'
        : 'Failed to unlock and merge. Please try again.'
      errorMessageElement.style.display = ''
      submitButtonElement.disabled = false
    }
  }

  function handleCancelButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
      eventCallbacks.onCancelled()
    }
  }

  submitButtonElement.addEventListener('click', handleSubmitButtonClick)
  cancelButtonElement.addEventListener('click', handleCancelButtonClick)

  recomputeSubmitEnabledState()

  return function cleanupUnlockMergeScreen() {
    submitButtonElement.removeEventListener('click', handleSubmitButtonClick)
    cancelButtonElement.removeEventListener('click', handleCancelButtonClick)
    passcodeFieldInterface.destroy()
    keyboardInstance.destroy()
    rootElement.classList.remove('bt-unlock-merge-screen-shell')
    rootElement.replaceChildren()
  }
}
