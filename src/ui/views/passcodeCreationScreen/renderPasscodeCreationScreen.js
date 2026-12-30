// Renders the first-launch "create your passcode" screen using the secure
// on-screen keyboard subsystem. No native input elements are used. The view
// follows the project's view-render-function pattern: returns a cleanup
// function that detaches every listener and child the view created.
//
// Mirrors the v1 PasscodeCreation.vue two-stage flow:
//   Stage 1: warning + initial passcode + confirm passcode + Create Passcode
//   Stage 2: severe warning + final re-entry + final severe warning + acknowledge
// The passcode is the local-only encryption key. There is no reset path, so
// the multi-stage flow plus the warnings are intentional safeguards.

import { logProblem } from '../../../logging/logProblem.js'
import { renderSecureOnScreenKeyboard } from '../../../secureInput/renderSecureOnScreenKeyboard.js'
import { renderSecureMaskedPasswordField } from '../../../secureInput/renderSecureMaskedPasswordField.js'
import {
  getActiveSecureFieldRegistration, setActiveSecureFieldRegistration, subscribeToActiveSecureFieldChanges
} from '../../../secureInput/secureInputActiveFieldRegistry.js'
import { runUserDataStorageTaskExclusively } from '../../../persistence/runUserDataStorageTaskExclusively.js'
import { saveDecryptedUserDataToIndexedDbWithPasscode } from '../../../persistence/saveDecryptedUserDataToIndexedDbWithPasscode.js'
import { setEncryptedUserDataSessionPasscode } from '../../../persistence/setEncryptedUserDataSessionPasscode.js'
import { renderCheckedPasscodeRules } from '../../widgets/passcodeRules/renderCheckedPasscodeRules.js'
import { logStep } from '../../../logging/logStep.js'

const SCREEN_TITLE_TEXT = 'Create your passcode'
const PASSCODE_MISMATCH_MESSAGE_TEXT = 'Passcodes do not match'
const SUBMIT_BUTTON_LABEL_TEXT = 'Create Passcode'
const ACKNOWLEDGE_BUTTON_LABEL_TEXT = 'Create Passcode'
// Making the key can take seconds on a phone.
const ACKNOWLEDGE_BUTTON_BUSY_TEXT = 'Creating…'
const CREATION_FAILED_MESSAGE_TEXT = 'The passcode could not be created. Nothing was saved. Close other apps and tabs, then try again.'
const STAGE_TWO_GO_BACK_BUTTON_LABEL_TEXT = 'Go Back'
const STAGE_ONE_BACK_BUTTON_LABEL_TEXT = 'Back'
// The user's own text (2026-12-02): the first part of each paragraph is bold.
const STAGE_ONE_WARNING_PARAGRAPHS = [
  ['Your passcode is never stored.', " Not on this device, not in your backup, and not by us. It can't be recovered or reset. If you forget it, your data can't be opened by anyone."],
  ['', "Don't share your passcode with anyone. If someone tells you that you're legally required to give it to them, you have the right to speak with a lawyer first."]
]
const STAGE_TWO_FIRST_SEVERE_WARNING_TEXT = 'Your data cannot be recovered if you forget your passcode. There is no reset option. Please store it somewhere safe.'
const STAGE_TWO_SECOND_SEVERE_WARNING_TEXT = 'This is your final confirmation. By proceeding, you acknowledge that you are responsible for remembering your passcode.'
const STAGE_TWO_FIELD_PLACEHOLDER_TEXT = 'Enter passcode again'
const STAGE_ONE_FIRST_PASSCODE_FIELD_LABEL_TEXT = 'Passcode'
const STAGE_ONE_CONFIRM_PASSCODE_FIELD_LABEL_TEXT = 'Confirm Passcode'
const STAGE_TWO_REENTRY_PASSCODE_FIELD_LABEL_TEXT = 'Re-enter Passcode'

function appendFieldLabel(parentElement, ownerDocument, labelText) {
  const labelElement = ownerDocument.createElement('div')
  labelElement.className = 'bt-passcode-creation-screen-field-label'
  labelElement.textContent = labelText
  parentElement.appendChild(labelElement)
}

function buildFreshEmptyUserDataRecord() {
  return {
    schemaVersion: 1,
    lastChangedTimestamp: null,
    userTopics: [],
    userEntries: []
  }
}

export function renderPasscodeCreationScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-passcode-creation-screen-container bt-scrolling-content'
  rootElement.appendChild(screenContainer)
  const actionBar = ownerDocument.createElement('div')
  actionBar.className = 'bt-passcode-creation-screen-action-bar bt-fixed-bottom-action-bar'
  rootElement.appendChild(actionBar)

  const screenTitleHeading = ownerDocument.createElement('h2')
  screenTitleHeading.className = 'bt-passcode-creation-screen-title'
  screenTitleHeading.textContent = SCREEN_TITLE_TEXT
  screenContainer.appendChild(screenTitleHeading)

  // ---------- Stage one ----------
  const stageOneContainer = ownerDocument.createElement('div')
  stageOneContainer.className = 'bt-passcode-creation-screen-stage-one-container'
  screenContainer.appendChild(stageOneContainer)

  const stageOneWarningElement = ownerDocument.createElement('div')
  stageOneWarningElement.className = 'bt-passcode-creation-screen-stage-one-warning'
  for (const [boldText, otherText] of STAGE_ONE_WARNING_PARAGRAPHS) {
    const paragraphElement = ownerDocument.createElement('p')
    const boldElement = ownerDocument.createElement('strong')
    boldElement.textContent = boldText
    paragraphElement.append(...(boldText ? [boldElement] : []), otherText)
    stageOneWarningElement.appendChild(paragraphElement)
  }
  stageOneContainer.appendChild(stageOneWarningElement)

  appendFieldLabel(stageOneContainer, ownerDocument, STAGE_ONE_FIRST_PASSCODE_FIELD_LABEL_TEXT)
  const firstPasscodeFieldHost = ownerDocument.createElement('div')
  firstPasscodeFieldHost.className = 'bt-passcode-creation-screen-field-host'
  stageOneContainer.appendChild(firstPasscodeFieldHost)
  const passcodeRules = renderCheckedPasscodeRules(stageOneContainer, { onCheckLoaded: () => recomputeStageOneValidationState() })

  appendFieldLabel(stageOneContainer, ownerDocument, STAGE_ONE_CONFIRM_PASSCODE_FIELD_LABEL_TEXT)
  const confirmPasscodeFieldHost = ownerDocument.createElement('div')
  confirmPasscodeFieldHost.className = 'bt-passcode-creation-screen-field-host'
  stageOneContainer.appendChild(confirmPasscodeFieldHost)

  const firstPasscodeField = renderSecureMaskedPasswordField(firstPasscodeFieldHost, {
    placeholder: 'Enter passcode', onReturnPressed: () => submitButtonElement.click()
  })
  const confirmPasscodeField = renderSecureMaskedPasswordField(confirmPasscodeFieldHost, {
    placeholder: 'Confirm passcode', onReturnPressed: () => submitButtonElement.click()
  })

  const mismatchMessageElement = ownerDocument.createElement('p')
  mismatchMessageElement.className = 'bt-passcode-creation-screen-mismatch-message'
  mismatchMessageElement.style.display = 'none'
  mismatchMessageElement.textContent = PASSCODE_MISMATCH_MESSAGE_TEXT
  stageOneContainer.appendChild(mismatchMessageElement)

  const submitButtonElement = ownerDocument.createElement('button')
  submitButtonElement.type = 'button'
  submitButtonElement.className = 'bt-passcode-creation-screen-submit-button'
  submitButtonElement.textContent = SUBMIT_BUTTON_LABEL_TEXT
  submitButtonElement.disabled = true

  // Stage-1 Back button (v1 PasscodeCreation.vue:79-80). Routes the user
  // back to the previous screen (intro / loginScreen hub) without saving.
  const stageOneBackButtonElement = ownerDocument.createElement('button')
  stageOneBackButtonElement.type = 'button'
  stageOneBackButtonElement.className = 'bt-passcode-creation-screen-back-button bt-themed-back-button'
  stageOneBackButtonElement.textContent = STAGE_ONE_BACK_BUTTON_LABEL_TEXT
  const stageOneButtons = [submitButtonElement, stageOneBackButtonElement]
  actionBar.append(...stageOneButtons)
  function handleStageOneBackButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onUserRequestedBack === 'function') {
      eventCallbacks.onUserRequestedBack()
    }
  }
  stageOneBackButtonElement.addEventListener('click', handleStageOneBackButtonClick)

  // ---------- Shared keyboard ----------
  const keyboardHostElement = ownerDocument.createElement('div')
  keyboardHostElement.className = 'bt-passcode-creation-screen-keyboard-host'
  rootElement.appendChild(keyboardHostElement)
  const keyboardInstance = renderSecureOnScreenKeyboard(keyboardHostElement)
  // The open keyboard takes half of a small screen. Below the first field, the
  // rules stay in view too.
  const unsubscribeFromActiveField = subscribeToActiveSecureFieldChanges(function keepActiveFieldInView() {
    const activeRegistration = getActiveSecureFieldRegistration()
    const fieldAndLastPart = [
      [firstPasscodeField, passcodeRules.rootElement], [confirmPasscodeField, confirmPasscodeField.rootElement]
    ].find(([oneField]) => oneField.fieldRegistration === activeRegistration)
    if (fieldAndLastPart && typeof fieldAndLastPart[1].scrollIntoView === 'function') fieldAndLastPart[1].scrollIntoView({ block: 'end' })
  })

  // Stage two field is created lazily on transition so that initial DOM
  // contains exactly the two stage-one fields.
  let finalReentryField = null
  let acknowledgeButtonElement = null
  let creationFailedMessageElement = null
  let stageTwoContainer = null

  function recomputeStageOneValidationState() {
    const firstPasscodeText = firstPasscodeField.readBufferedContent()
    const confirmPasscodeText = confirmPasscodeField.readBufferedContent()
    const bothFieldsAreNonEmpty = firstPasscodeText.length > 0 && confirmPasscodeText.length > 0
    const passcodesMatch = firstPasscodeText === confirmPasscodeText
    const showMismatchMessage = bothFieldsAreNonEmpty && !passcodesMatch
    mismatchMessageElement.style.display = showMismatchMessage ? '' : 'none'
    passcodeRules.showPasscode(firstPasscodeText)
    // The reason for a refusal can take a second line.
    const isFirstFieldActive = getActiveSecureFieldRegistration() === firstPasscodeField.fieldRegistration
    if (isFirstFieldActive && typeof passcodeRules.rootElement.scrollIntoView === 'function') passcodeRules.rootElement.scrollIntoView({ block: 'nearest' })
    submitButtonElement.disabled = !(passcodesMatch && passcodeRules.checkWhetherIsAccepted(firstPasscodeText))
  }

  function recomputeStageTwoValidationState() {
    if (!finalReentryField || !acknowledgeButtonElement) return
    const finalReentryText = finalReentryField.readBufferedContent()
    const chosenPasscodeText = firstPasscodeField.readBufferedContent()
    acknowledgeButtonElement.disabled = !(finalReentryText.length > 0 && finalReentryText === chosenPasscodeText)
  }

  function wrapFieldRegistrationWithChangeNotification(fieldInterface, onChangeCallback) {
    const originalAppendCharacter = fieldInterface.fieldRegistration.appendCharacter
    const originalDeleteLastCharacter = fieldInterface.fieldRegistration.deleteLastCharacter
    const originalClearBuffer = fieldInterface.fieldRegistration.clearBuffer
    fieldInterface.fieldRegistration.appendCharacter = function appendCharacterWithRevalidation(character) {
      originalAppendCharacter.call(fieldInterface.fieldRegistration, character)
      onChangeCallback()
    }
    fieldInterface.fieldRegistration.deleteLastCharacter = function deleteLastCharacterWithRevalidation() {
      originalDeleteLastCharacter.call(fieldInterface.fieldRegistration)
      onChangeCallback()
    }
    fieldInterface.fieldRegistration.clearBuffer = function clearBufferWithRevalidation() {
      originalClearBuffer.call(fieldInterface.fieldRegistration)
      onChangeCallback()
    }
  }
  wrapFieldRegistrationWithChangeNotification(firstPasscodeField, recomputeStageOneValidationState)
  wrapFieldRegistrationWithChangeNotification(confirmPasscodeField, recomputeStageOneValidationState)

  function transitionToStageTwo() {
    stageOneContainer.remove()

    stageTwoContainer = ownerDocument.createElement('div')
    stageTwoContainer.className = 'bt-passcode-creation-screen-stage-two-container'
    screenContainer.appendChild(stageTwoContainer)

    const firstSevereWarningElement = ownerDocument.createElement('p')
    firstSevereWarningElement.className = 'bt-passcode-creation-screen-stage-two-severe-warning'
    firstSevereWarningElement.textContent = STAGE_TWO_FIRST_SEVERE_WARNING_TEXT
    stageTwoContainer.appendChild(firstSevereWarningElement)

    appendFieldLabel(stageTwoContainer, ownerDocument, STAGE_TWO_REENTRY_PASSCODE_FIELD_LABEL_TEXT)
    const finalReentryFieldHost = ownerDocument.createElement('div')
    finalReentryFieldHost.className = 'bt-passcode-creation-screen-field-host'
    stageTwoContainer.appendChild(finalReentryFieldHost)
    finalReentryField = renderSecureMaskedPasswordField(finalReentryFieldHost, {
      placeholder: STAGE_TWO_FIELD_PLACEHOLDER_TEXT, onReturnPressed: () => acknowledgeButtonElement.click()
    })
    wrapFieldRegistrationWithChangeNotification(finalReentryField, recomputeStageTwoValidationState)

    const secondSevereWarningElement = ownerDocument.createElement('p')
    secondSevereWarningElement.className = 'bt-passcode-creation-screen-stage-two-severe-warning'
    secondSevereWarningElement.textContent = STAGE_TWO_SECOND_SEVERE_WARNING_TEXT
    stageTwoContainer.appendChild(secondSevereWarningElement)

    creationFailedMessageElement = ownerDocument.createElement('p')
    creationFailedMessageElement.className = 'bt-passcode-creation-screen-mismatch-message'
    creationFailedMessageElement.setAttribute('role', 'alert')
    stageTwoContainer.appendChild(creationFailedMessageElement)

    const goBackButtonElement = ownerDocument.createElement('button')
    goBackButtonElement.type = 'button'
    goBackButtonElement.className = 'bt-passcode-creation-screen-go-back-button bt-themed-back-button'
    goBackButtonElement.textContent = STAGE_TWO_GO_BACK_BUTTON_LABEL_TEXT
    goBackButtonElement.addEventListener('click', transitionBackToStageOne)

    acknowledgeButtonElement = ownerDocument.createElement('button')
    acknowledgeButtonElement.type = 'button'
    acknowledgeButtonElement.className = 'bt-passcode-creation-screen-acknowledge-button'
    acknowledgeButtonElement.textContent = ACKNOWLEDGE_BUTTON_LABEL_TEXT
    acknowledgeButtonElement.disabled = true
    acknowledgeButtonElement.addEventListener('click', handleAcknowledgeButtonClick)
    actionBar.replaceChildren(goBackButtonElement, acknowledgeButtonElement)

    recomputeStageTwoValidationState()
    // Ready to type, with the keyboard up.
    setActiveSecureFieldRegistration(finalReentryField.fieldRegistration)
  }

  function transitionBackToStageOne() {
    if (stageTwoContainer) {
      if (finalReentryField) {
        finalReentryField.destroy()
        finalReentryField = null
      }
      stageTwoContainer.remove()
      stageTwoContainer = null
      acknowledgeButtonElement = null
    }
    screenContainer.appendChild(stageOneContainer)
    actionBar.replaceChildren(...stageOneButtons)
    recomputeStageOneValidationState()
  }

  function handleSubmitButtonClick() {
    const chosenPasscodeText = firstPasscodeField.readBufferedContent()
    const confirmedPasscodeText = confirmPasscodeField.readBufferedContent()
    if (!passcodeRules.checkWhetherIsAccepted(chosenPasscodeText)) return
    if (chosenPasscodeText !== confirmedPasscodeText) {
      mismatchMessageElement.style.display = ''
      return
    }
    transitionToStageTwo()
  }
  submitButtonElement.addEventListener('click', handleSubmitButtonClick)

  async function handleAcknowledgeButtonClick() {
    const chosenPasscodeText = firstPasscodeField.readBufferedContent()
    const finalReentryText = finalReentryField ? finalReentryField.readBufferedContent() : ''
    if (finalReentryText !== chosenPasscodeText || chosenPasscodeText.length === 0) return
    const pressedButton = acknowledgeButtonElement
    pressedButton.disabled = true
    pressedButton.textContent = ACKNOWLEDGE_BUTTON_BUSY_TEXT
    creationFailedMessageElement.textContent = ''
    const freshEmptyUserData = buildFreshEmptyUserDataRecord()
    try {
      await runUserDataStorageTaskExclusively(() => saveDecryptedUserDataToIndexedDbWithPasscode(freshEmptyUserData, chosenPasscodeText))
    } catch (creationError) {
      logProblem('The passcode was not created', creationError)
      pressedButton.disabled = false
      pressedButton.textContent = ACKNOWLEDGE_BUTTON_LABEL_TEXT
      creationFailedMessageElement.textContent = CREATION_FAILED_MESSAGE_TEXT
      if (creationFailedMessageElement.scrollIntoView) creationFailedMessageElement.scrollIntoView({ block: 'end' })
      return
    }
    setEncryptedUserDataSessionPasscode(chosenPasscodeText)
    logStep('A passcode was created, with no data yet')
    firstPasscodeField.clearBuffer()
    confirmPasscodeField.clearBuffer()
    if (finalReentryField) finalReentryField.clearBuffer()
    if (eventCallbacks && typeof eventCallbacks.onPasscodeCreationCompleted === 'function') {
      // Pass the freshly-saved user data so the router can populate
      // applicationState.userData / rootTopics in one place. Without this
      // HomeScreen renders the empty-state on the very first launch even
      // though IDB has the empty user-data record.
      eventCallbacks.onPasscodeCreationCompleted(freshEmptyUserData)
    }
  }

  recomputeStageOneValidationState()

  return function cleanupPasscodeCreationScreen() {
    passcodeRules.stop()
    submitButtonElement.removeEventListener('click', handleSubmitButtonClick)
    stageOneBackButtonElement.removeEventListener('click', handleStageOneBackButtonClick)
    firstPasscodeField.destroy()
    confirmPasscodeField.destroy()
    if (finalReentryField) {
      finalReentryField.destroy()
      finalReentryField = null
    }
    unsubscribeFromActiveField()
    keyboardInstance.destroy()
    keyboardHostElement.remove()
    rootElement.replaceChildren()
  }
}
