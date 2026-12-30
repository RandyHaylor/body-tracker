// Renders the inactivity-lock re-entry screen. Mirrors v1 LockScreen.vue
// VERBATIM with one important quirk preserved: the unlock check is a plain
// string-equality compare against the in-memory session passcode (NOT a
// re-decrypt). See docs/security/inactivity-lock-spec.md and
// computeUnlockResultByComparingProvidedPasscodeAgainstSessionPasscode.
//
// Wrong attempts are recorded via recordWrongPasscodeAttemptAndCheckForWipeThreshold;
// the 10th wrong attempt triggers wipeAllLocallyStoredUserData and invokes
// onAllAttemptsExhaustedAndDataWiped(). After the wipe the UI latches: the
// passcode field and unlock button stay disabled and a wipe message is shown
// in place of the attempts-remaining indicator.

import { renderSecureOnScreenKeyboard } from '../../../secureInput/renderSecureOnScreenKeyboard.js'
import { renderSecureMaskedPasswordField } from '../../../secureInput/renderSecureMaskedPasswordField.js'
import { setActiveSecureFieldRegistration } from '../../../secureInput/secureInputActiveFieldRegistry.js'
import { computeUnlockResultByComparingProvidedPasscodeAgainstSessionPasscode } from '../../../security/computeUnlockResultByComparingProvidedPasscodeAgainstSessionPasscode.js'
import { recordWrongPasscodeAttemptAndCheckForWipeThreshold, recordCorrectPasscodeAttemptToResetWipeCounter } from '../../../security/recordWrongPasscodeAttemptAndCheckForWipeThreshold.js'
import { wipeAllLocallyStoredUserData } from '../../../persistence/wipeAllLocallyStoredUserData.js'
import { getEncryptedUserDataSessionPasscode } from '../../../persistence/getEncryptedUserDataSessionPasscode.js'
import { createWrongPasscodeAnnouncer } from '../../widgets/wrongPasscodeAnnouncer/createWrongPasscodeAnnouncer.js'
import { logStep } from '../../../logging/logStep.js'

const SCREEN_TITLE_TEXT = 'Unlock Your Data'
const PASSCODE_FIELD_PLACEHOLDER_TEXT = 'Enter passcode'
const PASSCODE_FIELD_LABEL_TEXT = 'Passcode'
const UNLOCK_BUTTON_LABEL_TEXT = 'Unlock'
const WIPE_MESSAGE_TEXT = 'All data has been erased'
const MAX_FAILED_ATTEMPTS_BEFORE_WIPE = 10

export function renderLockScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-lock-screen-shell')
  const { announceWrongPasscode, announceErasedData } = createWrongPasscodeAnnouncer(ownerDocument)

  let localFailedAttemptCount = 0
  let isWipedLatched = false

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-lock-screen-container'
  rootElement.appendChild(screenContainer)

  const titleHeading = ownerDocument.createElement('h2')
  titleHeading.className = 'bt-lock-screen-title'
  titleHeading.textContent = SCREEN_TITLE_TEXT
  screenContainer.appendChild(titleHeading)

  const wipeMessageElement = ownerDocument.createElement('div')
  wipeMessageElement.className = 'bt-lock-screen-wipe-message'
  wipeMessageElement.textContent = WIPE_MESSAGE_TEXT
  wipeMessageElement.style.display = 'none'
  screenContainer.appendChild(wipeMessageElement)

  const attemptsRemainingElement = ownerDocument.createElement('p')
  attemptsRemainingElement.className = 'bt-lock-screen-attempts-remaining'
  screenContainer.appendChild(attemptsRemainingElement)

  function updateAttemptsRemainingText() {
    const remainingAttemptCount = MAX_FAILED_ATTEMPTS_BEFORE_WIPE - localFailedAttemptCount
    attemptsRemainingElement.textContent = remainingAttemptCount + ' attempts remaining'
  }
  updateAttemptsRemainingText()

  const fieldLabelElement = ownerDocument.createElement('div')
  fieldLabelElement.className = 'bt-lock-screen-field-label'
  fieldLabelElement.textContent = PASSCODE_FIELD_LABEL_TEXT
  screenContainer.appendChild(fieldLabelElement)

  const passcodeFieldHost = ownerDocument.createElement('div')
  passcodeFieldHost.className = 'bt-lock-screen-passcode-field-host'
  screenContainer.appendChild(passcodeFieldHost)
  const passcodeField = renderSecureMaskedPasswordField(passcodeFieldHost, {
    placeholder: PASSCODE_FIELD_PLACEHOLDER_TEXT, onReturnPressed: () => unlockButtonElement.click()
  })

  const actionButtonsContainer = ownerDocument.createElement('div')
  actionButtonsContainer.className = 'bt-lock-screen-action-buttons bt-fixed-bottom-action-bar'
  screenContainer.appendChild(actionButtonsContainer)

  const unlockButtonElement = ownerDocument.createElement('button')
  unlockButtonElement.type = 'button'
  unlockButtonElement.className = 'bt-lock-screen-unlock-button'
  unlockButtonElement.textContent = UNLOCK_BUTTON_LABEL_TEXT
  actionButtonsContainer.appendChild(unlockButtonElement)

  const keyboardHostElement = ownerDocument.createElement('div')
  keyboardHostElement.className = 'bt-lock-screen-keyboard-host'
  rootElement.appendChild(keyboardHostElement)
  const keyboardInstance = renderSecureOnScreenKeyboard(keyboardHostElement)

  function latchWipedUiState() {
    isWipedLatched = true
    wipeMessageElement.style.display = ''
    attemptsRemainingElement.style.display = 'none'
    unlockButtonElement.disabled = true
    passcodeField.clearBuffer()
  }

  async function handleUnlockButtonClick() {
    if (isWipedLatched) return
    const enteredPasscodeText = passcodeField.readBufferedContent()
    if (!enteredPasscodeText.trim()) return
    let sessionPasscodeText
    try {
      sessionPasscodeText = getEncryptedUserDataSessionPasscode()
    } catch (sessionLookupError) {
      sessionPasscodeText = null
    }
    const unlockResult = computeUnlockResultByComparingProvidedPasscodeAgainstSessionPasscode(
      enteredPasscodeText,
      sessionPasscodeText
    )
    if (unlockResult === 'CORRECT') {
      logStep('Unlocked')
      recordCorrectPasscodeAttemptToResetWipeCounter()
      localFailedAttemptCount = 0
      updateAttemptsRemainingText()
      setActiveSecureFieldRegistration(null)
      passcodeField.clearBuffer()
      if (eventCallbacks && typeof eventCallbacks.onUnlockSucceeded === 'function') {
        eventCallbacks.onUnlockSucceeded()
      }
      return
    }
    const wipeThresholdResult = recordWrongPasscodeAttemptAndCheckForWipeThreshold()
    localFailedAttemptCount += 1
    passcodeField.clearBuffer()
    if (wipeThresholdResult.shouldWipeAllUserData) {
      await wipeAllLocallyStoredUserData()
      announceErasedData()
      latchWipedUiState()
      if (eventCallbacks && typeof eventCallbacks.onAllAttemptsExhaustedAndDataWiped === 'function') {
        eventCallbacks.onAllAttemptsExhaustedAndDataWiped()
      }
      return
    }
    updateAttemptsRemainingText()
    announceWrongPasscode(wipeThresholdResult.remainingAttemptCount)
  }
  unlockButtonElement.addEventListener('click', handleUnlockButtonClick)

  return function cleanupLockScreen() {
    unlockButtonElement.removeEventListener('click', handleUnlockButtonClick)
    passcodeField.destroy()
    keyboardInstance.destroy()
    keyboardHostElement.remove()
    rootElement.classList.remove('bt-lock-screen-shell')
    rootElement.replaceChildren()
  }
}
