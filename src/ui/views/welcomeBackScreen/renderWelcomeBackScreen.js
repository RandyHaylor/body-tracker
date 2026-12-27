// Renders the streamlined "happy path" re-entry screen for an existing
// local user. Mirrors v1's WelcomeBackScreen.vue: a single masked passcode
// field, a Log in button that emits the typed passcode, and an
// "Other ways to log in" button that surfaces the full login screen.
//
// This view does NOT validate the passcode against stored data — that is
// the host's responsibility (LoginScreen / loginWithPasscodeAndLoadDecryptedUserData).
// It only enforces non-empty input and forwards the buffered content.

import { renderSecureOnScreenKeyboard } from '../../../secureInput/renderSecureOnScreenKeyboard.js'
import { renderSecureMaskedPasswordField } from '../../../secureInput/renderSecureMaskedPasswordField.js'
import { setActiveSecureFieldRegistration, subscribeToActiveSecureFieldChanges } from '../../../secureInput/secureInputActiveFieldRegistry.js'

const SCREEN_TITLE_TEXT = 'Welcome Back!'
const PASSCODE_FIELD_PLACEHOLDER_TEXT = 'Tap to enter passcode'
const PASSCODE_FIELD_LABEL_TEXT = 'Your Passcode'
const LOGIN_BUTTON_LABEL_TEXT = 'Log in'
const OTHER_WAYS_BUTTON_LABEL_TEXT = 'Other ways to log in'
const BACK_BUTTON_LABEL_TEXT = 'Back'
const EMPTY_PASSCODE_VALIDATION_MESSAGE_TEXT = 'Enter your passcode to continue'

export function renderWelcomeBackScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-welcome-back-screen-shell')

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-welcome-back-screen-container'
  rootElement.appendChild(screenContainer)

  const titleHeading = ownerDocument.createElement('h2')
  titleHeading.className = 'bt-welcome-back-screen-title'
  titleHeading.textContent = SCREEN_TITLE_TEXT
  screenContainer.appendChild(titleHeading)

  const localLoginBlock = ownerDocument.createElement('div')
  localLoginBlock.className = 'bt-welcome-back-screen-local-login-block'
  screenContainer.appendChild(localLoginBlock)

  const fieldLabelElement = ownerDocument.createElement('div')
  fieldLabelElement.className = 'bt-welcome-back-screen-field-label'
  fieldLabelElement.textContent = PASSCODE_FIELD_LABEL_TEXT
  localLoginBlock.appendChild(fieldLabelElement)

  const passcodeFieldHost = ownerDocument.createElement('div')
  passcodeFieldHost.className = 'bt-welcome-back-screen-field-host'
  localLoginBlock.appendChild(passcodeFieldHost)
  const passcodeField = renderSecureMaskedPasswordField(passcodeFieldHost, {
    placeholder: PASSCODE_FIELD_PLACEHOLDER_TEXT, isPasscode: true
  })

  const validationErrorElement = ownerDocument.createElement('p')
  validationErrorElement.className = 'bt-welcome-back-screen-validation-error'
  validationErrorElement.style.display = 'none'
  localLoginBlock.appendChild(validationErrorElement)

  const loginButtonElement = ownerDocument.createElement('button')
  loginButtonElement.type = 'button'
  loginButtonElement.className = 'bt-welcome-back-screen-login-button'
  loginButtonElement.textContent = LOGIN_BUTTON_LABEL_TEXT
  localLoginBlock.appendChild(loginButtonElement)

  const actionButtonsContainer = ownerDocument.createElement('div')
  actionButtonsContainer.className = 'bt-welcome-back-screen-action-buttons bt-fixed-bottom-action-bar'
  screenContainer.appendChild(actionButtonsContainer)

  const otherWaysButtonElement = ownerDocument.createElement('button')
  otherWaysButtonElement.type = 'button'
  otherWaysButtonElement.className = 'bt-welcome-back-screen-other-ways-button'
  otherWaysButtonElement.textContent = OTHER_WAYS_BUTTON_LABEL_TEXT
  actionButtonsContainer.appendChild(otherWaysButtonElement)

  // Back button (v1 WelcomeBackScreen.vue:56). Routes the user back out
  // of the welcome-back screen without submitting a passcode.
  const backButtonElement = ownerDocument.createElement('button')
  backButtonElement.type = 'button'
  backButtonElement.className = 'bt-welcome-back-screen-back-button bt-themed-back-button'
  backButtonElement.textContent = BACK_BUTTON_LABEL_TEXT
  actionButtonsContainer.appendChild(backButtonElement)

  const keyboardHostElement = ownerDocument.createElement('div')
  keyboardHostElement.className = 'bt-welcome-back-screen-keyboard-host'
  rootElement.appendChild(keyboardHostElement)
  const keyboardInstance = renderSecureOnScreenKeyboard(keyboardHostElement)

  // Per v1: switching the active secure field clears any active validation error.
  const unsubscribeFromActiveFieldChanges = subscribeToActiveSecureFieldChanges(function clearValidationOnFieldFocusChange() {
    if (validationErrorElement.style.display !== 'none') {
      validationErrorElement.style.display = 'none'
      validationErrorElement.textContent = ''
    }
  })

  function showEmptyPasscodeValidationMessage() {
    validationErrorElement.textContent = EMPTY_PASSCODE_VALIDATION_MESSAGE_TEXT
    validationErrorElement.style.display = ''
  }

  function handleLoginButtonClick() {
    const enteredPasscodeText = passcodeField.readBufferedContent()
    if (!enteredPasscodeText.trim()) {
      showEmptyPasscodeValidationMessage()
      return
    }
    validationErrorElement.style.display = 'none'
    validationErrorElement.textContent = ''
    // v1 clears the selected secure field after submit.
    setActiveSecureFieldRegistration(null)
    if (eventCallbacks && typeof eventCallbacks.onUserSubmittedPasscode === 'function') {
      eventCallbacks.onUserSubmittedPasscode(enteredPasscodeText)
    }
  }
  loginButtonElement.addEventListener('click', handleLoginButtonClick)

  function handleOtherWaysButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onUserRequestedOtherLoginOptions === 'function') {
      eventCallbacks.onUserRequestedOtherLoginOptions()
    }
  }
  otherWaysButtonElement.addEventListener('click', handleOtherWaysButtonClick)

  function handleBackButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onUserRequestedBack === 'function') {
      eventCallbacks.onUserRequestedBack()
    }
  }
  backButtonElement.addEventListener('click', handleBackButtonClick)

  return function cleanupWelcomeBackScreen() {
    loginButtonElement.removeEventListener('click', handleLoginButtonClick)
    otherWaysButtonElement.removeEventListener('click', handleOtherWaysButtonClick)
    backButtonElement.removeEventListener('click', handleBackButtonClick)
    unsubscribeFromActiveFieldChanges()
    passcodeField.destroy()
    keyboardInstance.destroy()
    keyboardHostElement.remove()
    rootElement.classList.remove('bt-welcome-back-screen-shell')
    rootElement.replaceChildren()
  }
}
