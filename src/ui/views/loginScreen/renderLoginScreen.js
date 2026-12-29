// Renders the login hub screen (v1: LoginScreen.vue + LocalLoginBlock.vue
// merged into one view, since the LocalLoginBlock is only used here in v2's
// flow). Mirrors v1 verbatim: five action paths plus a passcode block.
//
// User actions:
//  - "New Local User" -> onUserChoseCreateNewLocalUser()
//  - Local passcode submit -> attempts decrypt via
//      loginWithPasscodeAndLoadDecryptedUserData. On success ->
//      onLoginCompleted(decryptedUserData). On wrong PIN -> records the
//      attempt; on the 10th wrong attempt -> wipes local data and invokes
//      onAllAttemptsExhaustedAndDataWiped(). Only a wrong PIN counts, no other
//      reason why the data does not open.
//  - "Delete it and start new", instead of the passcode when the data was saved by
//      another version of the app ->
//      onUserChoseCreateNewLocalUserAfterAcknowledgingExistingDataLoss()
//  - "Import from Encrypted File" -> onUserChoseImportFromEncryptedFile()
//  - "Import from Google Drive" -> onUserChoseImportFromGoogleDrive()
//  - "Delete Local User Files" -> onUserChoseDeleteLocalFiles()
//  - "Back" -> onUserRequestedBack()
//
// applicationState.hasLocalEncryptedUserData (boolean) toggles the
// passcode label text and disables the delete button when there is no
// local data to act on (mirrors v1's hasLocalData prop).

import { keepElementInViewWhileTyping } from '../../../secureInput/keepElementInViewWhileTyping.js'
import { renderSecureOnScreenKeyboard } from '../../../secureInput/renderSecureOnScreenKeyboard.js'
import { renderSecureMaskedPasswordField } from '../../../secureInput/renderSecureMaskedPasswordField.js'
import { setActiveSecureFieldRegistration, subscribeToActiveSecureFieldChanges } from '../../../secureInput/secureInputActiveFieldRegistry.js'
import { loginWithPasscodeAndLoadDecryptedUserData } from '../../../persistence/loginWithPasscodeAndLoadDecryptedUserData.js'
import { recordWrongPasscodeAttemptAndCheckForWipeThreshold, recordCorrectPasscodeAttemptToResetWipeCounter } from '../../../security/recordWrongPasscodeAttemptAndCheckForWipeThreshold.js'
import { wipeAllLocallyStoredUserData } from '../../../persistence/wipeAllLocallyStoredUserData.js'
import { recognizeStoredUserData } from '../../../persistence/recognizeStoredUserData.js'
import { checkWhetherLocalEncryptedUserDataExists } from '../../../persistence/checkWhetherLocalEncryptedUserDataExists.js'
import { renderOverwriteExistingLocalUserDataWarningOverlay } from '../../widgets/overwriteWarningOverlay/renderOverwriteExistingLocalUserDataWarningOverlay.js'
import { KEY_PROBLEM_TEXTS } from '../../keyProblemTexts.js'
import { renderAppTitle } from '../../widgets/appTitle/renderAppTitle.js'
import { createWrongPasscodeAnnouncer } from '../../widgets/wrongPasscodeAnnouncer/createWrongPasscodeAnnouncer.js'
import { logStep } from '../../../logging/logStep.js'
import { installAutoHidingScrollbarBehaviorOnElement } from '../../scrollbar/installAutoHidingScrollbarBehaviorOnElement.js'

const NEW_LOCAL_USER_TITLE_TEXT = 'New Local User'
const NEW_LOCAL_USER_HINT_TEXT = '(start here!)'
const NEW_LOCAL_USER_DESCRIPTION_TEXT = 'Start fresh with a new encrypted local profile'
const PASSCODE_LABEL_RESUME_TEXT = 'Passcode (resume here!)'
const PASSCODE_LABEL_NO_LOCAL_FILES_TEXT = 'no local files present'
const PASSCODE_FIELD_PLACEHOLDER_TEXT = 'Tap to enter passcode'
const LOGIN_BUTTON_LABEL_TEXT = 'Log in'
// Checking the passcode can take seconds on a phone.
const LOGIN_BUTTON_BUSY_TEXT = 'Opening…'
const IMPORT_ENCRYPTED_FILE_TITLE_TEXT = 'Import from Encrypted File'
const IMPORT_ENCRYPTED_FILE_DESCRIPTION_TEXT = 'Load a previously exported encrypted data file'
const IMPORT_GOOGLE_DRIVE_TITLE_TEXT = 'Import from Google Drive'
const IMPORT_GOOGLE_DRIVE_DESCRIPTION_TEXT = 'Load your data from Google Drive encrypted folder'
const DELETE_LOCAL_FILES_TITLE_TEXT = 'Delete Local User Files'
const DELETE_LOCAL_FILES_DESCRIPTION_TEXT = 'Remove all profile data stored on this device'
const BACK_BUTTON_LABEL_TEXT = 'Back'
const EMPTY_PASSCODE_VALIDATION_MESSAGE_TEXT = 'Enter your passcode to continue'
const WRONG_PASSCODE_VALIDATION_MESSAGE_TEXT = 'Incorrect passcode'
const DATA_NOT_OPENED_MESSAGE_TEXT = 'The data on this device could not be opened. This was not counted as a wrong passcode. You can try again, or import a saved data file or backup below.'
const OTHER_VERSION_MESSAGE_TEXT = "The data on this device was saved by another version of the app. This version can't open it."
const DELETE_AND_START_NEW_BUTTON_LABEL_TEXT = 'Delete it and start new'
const NO_LOCAL_DATA_VALIDATION_MESSAGE_TEXT = 'No local user data found'

function appendOptionButtonContent(buttonElement, ownerDocument, optionTitle, optionHintText, optionDescriptionText) {
  const titleSpan = ownerDocument.createElement('span')
  titleSpan.className = 'bt-login-screen-option-title'
  titleSpan.textContent = optionTitle
  if (optionHintText) {
    const hintSpan = ownerDocument.createElement('span')
    hintSpan.className = 'bt-login-screen-option-hint'
    hintSpan.textContent = ' ' + optionHintText
    titleSpan.appendChild(hintSpan)
  }
  buttonElement.appendChild(titleSpan)
  const descriptionSpan = ownerDocument.createElement('span')
  descriptionSpan.className = 'bt-login-screen-option-description'
  descriptionSpan.textContent = optionDescriptionText
  buttonElement.appendChild(descriptionSpan)
}

export function renderLoginScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-login-screen-shell')
  const { announceWrongPasscode, announceErasedData } = createWrongPasscodeAnnouncer(ownerDocument)

  const hasLocalEncryptedUserData = !!(applicationState && applicationState.hasLocalEncryptedUserData)

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-login-screen-container'
  rootElement.appendChild(screenContainer)

  const optionsListContainer = ownerDocument.createElement('div')
  optionsListContainer.className = 'bt-login-screen-options-list bt-non-displacing-scrollbar'
  screenContainer.appendChild(optionsListContainer)
  const uninstallAutoHidingScrollbarOnLoginOptionsList = installAutoHidingScrollbarBehaviorOnElement(optionsListContainer)

  // Scrolls with the choices, so it takes no room from them while typing.
  renderAppTitle(optionsListContainer)

  // --- New Local User ---
  const createLocalUserButton = ownerDocument.createElement('button')
  createLocalUserButton.type = 'button'
  createLocalUserButton.className = 'bt-login-screen-option-button bt-login-screen-create-local-user-button'
  appendOptionButtonContent(createLocalUserButton, ownerDocument, NEW_LOCAL_USER_TITLE_TEXT, NEW_LOCAL_USER_HINT_TEXT, NEW_LOCAL_USER_DESCRIPTION_TEXT)
  optionsListContainer.appendChild(createLocalUserButton)

  // --- Local Login Block ---
  const localLoginBlock = ownerDocument.createElement('div')
  localLoginBlock.className = 'bt-login-screen-local-login-block'
  optionsListContainer.appendChild(localLoginBlock)

  const passcodeLabelElement = ownerDocument.createElement('div')
  passcodeLabelElement.className = 'bt-login-screen-passcode-label'
  localLoginBlock.appendChild(passcodeLabelElement)

  const passcodeFieldHost = ownerDocument.createElement('div')
  passcodeFieldHost.className = 'bt-login-screen-passcode-field-host'
  localLoginBlock.appendChild(passcodeFieldHost)
  const passcodeField = renderSecureMaskedPasswordField(passcodeFieldHost, {
    placeholder: PASSCODE_FIELD_PLACEHOLDER_TEXT
  })

  const validationErrorElement = ownerDocument.createElement('p')
  validationErrorElement.className = 'bt-login-screen-validation-error'
  validationErrorElement.style.display = 'none'
  localLoginBlock.appendChild(validationErrorElement)

  const localLoginButton = ownerDocument.createElement('button')
  localLoginButton.type = 'button'
  localLoginButton.className = 'bt-login-screen-local-login-button'
  localLoginButton.textContent = LOGIN_BUTTON_LABEL_TEXT
  localLoginBlock.appendChild(localLoginButton)

  // --- Import Encrypted File ---
  const importEncryptedFileButton = ownerDocument.createElement('button')
  importEncryptedFileButton.type = 'button'
  importEncryptedFileButton.className = 'bt-login-screen-option-button bt-login-screen-import-encrypted-file-button'
  appendOptionButtonContent(importEncryptedFileButton, ownerDocument, IMPORT_ENCRYPTED_FILE_TITLE_TEXT, '', IMPORT_ENCRYPTED_FILE_DESCRIPTION_TEXT)
  optionsListContainer.appendChild(importEncryptedFileButton)

  // --- Import Google Drive ---
  const importGoogleDriveButton = ownerDocument.createElement('button')
  importGoogleDriveButton.type = 'button'
  importGoogleDriveButton.className = 'bt-login-screen-option-button bt-login-screen-import-google-drive-button'
  appendOptionButtonContent(importGoogleDriveButton, ownerDocument, IMPORT_GOOGLE_DRIVE_TITLE_TEXT, '', IMPORT_GOOGLE_DRIVE_DESCRIPTION_TEXT)
  optionsListContainer.appendChild(importGoogleDriveButton)

  // --- Delete Local Files (danger) ---
  const deleteLocalFilesButton = ownerDocument.createElement('button')
  deleteLocalFilesButton.type = 'button'
  deleteLocalFilesButton.className = 'bt-login-screen-option-button bt-login-screen-option-button--danger bt-login-screen-delete-local-files-button'
  appendOptionButtonContent(deleteLocalFilesButton, ownerDocument, DELETE_LOCAL_FILES_TITLE_TEXT, '', DELETE_LOCAL_FILES_DESCRIPTION_TEXT)
  optionsListContainer.appendChild(deleteLocalFilesButton)

  // The passed-in flag is only a first guess; the router never sets it, so the
  // screen checks IndexedDB itself and corrects the controls once that resolves.
  function applyLocalDataPresenceToLoginControls(localDataIsPresent) {
    localLoginBlock.classList.toggle('bt-login-screen-local-login-block--disabled', !localDataIsPresent)
    passcodeLabelElement.textContent = localDataIsPresent
      ? PASSCODE_LABEL_RESUME_TEXT
      : PASSCODE_LABEL_NO_LOCAL_FILES_TEXT
    localLoginButton.disabled = !localDataIsPresent
    deleteLocalFilesButton.classList.toggle('bt-login-screen-option-button--disabled', !localDataIsPresent)
    deleteLocalFilesButton.disabled = !localDataIsPresent
  }
  applyLocalDataPresenceToLoginControls(hasLocalEncryptedUserData)
  recognizeStoredUserData().then(function showControlsForStoredData(storedData) {
    applyLocalDataPresenceToLoginControls(storedData !== 'none')
    if (storedData === 'otherVersion') showThatDataIsOfAnotherVersion()
  })

  function showThatDataIsOfAnotherVersion() {
    logStep('The data on this device was saved by another version of the app')
    setActiveSecureFieldRegistration(null)
    passcodeField.clearBuffer()
    const messageElement = ownerDocument.createElement('p')
    messageElement.className = 'bt-login-screen-other-version-message'
    messageElement.setAttribute('role', 'status')
    const deleteAndStartNewButton = ownerDocument.createElement('button')
    deleteAndStartNewButton.type = 'button'
    deleteAndStartNewButton.className = 'bt-login-screen-local-login-button'
    deleteAndStartNewButton.textContent = DELETE_AND_START_NEW_BUTTON_LABEL_TEXT
    deleteAndStartNewButton.addEventListener('click', () => eventCallbacks.onUserChoseCreateNewLocalUserAfterAcknowledgingExistingDataLoss())
    localLoginBlock.replaceChildren(messageElement, deleteAndStartNewButton)
    messageElement.textContent = OTHER_VERSION_MESSAGE_TEXT
  }

  // --- Action Buttons (Back) ---
  const actionButtonsContainer = ownerDocument.createElement('div')
  actionButtonsContainer.className = 'bt-login-screen-action-buttons bt-fixed-bottom-action-bar'
  screenContainer.appendChild(actionButtonsContainer)

  const backButtonElement = ownerDocument.createElement('button')
  backButtonElement.type = 'button'
  backButtonElement.className = 'bt-login-screen-back-button bt-themed-back-button'
  backButtonElement.textContent = BACK_BUTTON_LABEL_TEXT
  actionButtonsContainer.appendChild(backButtonElement)

  // --- Keyboard host (sibling of content container) ---
  const keyboardHostElement = ownerDocument.createElement('div')
  keyboardHostElement.className = 'bt-login-screen-keyboard-host'
  rootElement.appendChild(keyboardHostElement)
  const keyboardInstance = renderSecureOnScreenKeyboard(keyboardHostElement)
  const stopKeepingCardInView = keepElementInViewWhileTyping(passcodeField, localLoginBlock)

  // Per v1: switching the active secure field clears any active validation error.
  const unsubscribeFromActiveFieldChanges = subscribeToActiveSecureFieldChanges(function clearValidationOnFieldFocusChange() {
    if (validationErrorElement.style.display !== 'none') {
      validationErrorElement.style.display = 'none'
      validationErrorElement.textContent = ''
    }
  })

  function showValidationMessage(messageText) {
    validationErrorElement.textContent = messageText
    validationErrorElement.style.display = ''
  }

  async function handleLocalLoginButtonClick() {
    const enteredPasscodeText = passcodeField.readBufferedContent()
    if (!enteredPasscodeText.trim()) {
      showValidationMessage(EMPTY_PASSCODE_VALIDATION_MESSAGE_TEXT)
      return
    }
    localLoginButton.disabled = true
    localLoginButton.textContent = LOGIN_BUTTON_BUSY_TEXT
    try {
      const decryptedUserData = await loginWithPasscodeAndLoadDecryptedUserData(enteredPasscodeText)
      if (decryptedUserData === null) {
        // No local data exists at all — surface a clear message.
        showValidationMessage(NO_LOCAL_DATA_VALIDATION_MESSAGE_TEXT)
        localLoginButton.disabled = false
        return
      }
      recordCorrectPasscodeAttemptToResetWipeCounter()
      setActiveSecureFieldRegistration(null)
      passcodeField.clearBuffer()
      if (eventCallbacks && typeof eventCallbacks.onLoginCompleted === 'function') {
        eventCallbacks.onLoginCompleted(decryptedUserData)
      }
    } catch (openingError) {
      if (openingError.code === 'OTHER_VERSION') {
        showThatDataIsOfAnotherVersion()
        return
      }
      if (openingError.code !== 'WRONG_PIN') {
        showValidationMessage(openingError.code === 'KEY_NOT_CALCULATED' ? KEY_PROBLEM_TEXTS.login : DATA_NOT_OPENED_MESSAGE_TEXT)
        passcodeField.clearBuffer()
        localLoginButton.disabled = false
        return
      }
      const wipeThresholdResult = recordWrongPasscodeAttemptAndCheckForWipeThreshold()
      if (wipeThresholdResult.shouldWipeAllUserData) {
        await wipeAllLocallyStoredUserData()
        announceErasedData()
        passcodeField.clearBuffer()
        if (eventCallbacks && typeof eventCallbacks.onAllAttemptsExhaustedAndDataWiped === 'function') {
          eventCallbacks.onAllAttemptsExhaustedAndDataWiped()
        }
        return
      }
      showValidationMessage(WRONG_PASSCODE_VALIDATION_MESSAGE_TEXT)
      announceWrongPasscode(wipeThresholdResult.remainingAttemptCount)
      passcodeField.clearBuffer()
      localLoginButton.disabled = false
    } finally {
      localLoginButton.textContent = LOGIN_BUTTON_LABEL_TEXT
    }
  }
  localLoginButton.addEventListener('click', handleLocalLoginButtonClick)

  // The three destructive paths (create-new-local-user, import-from-file,
  // import-from-google-drive) all need the v1 overwrite-warning overlay
  // when local data already exists. See App.vue:141-148, 239-247, 253-259,
  // 837-846. On confirm: caller routes to deleteLocalFiles with a
  // postDeletionContext so the chain resumes after the wipe. On cancel:
  // close the overlay and stay on the hub.
  let cleanupActiveOverwriteWarningOverlay = null
  function dismissActiveOverwriteWarningOverlayIfMounted() {
    if (typeof cleanupActiveOverwriteWarningOverlay === 'function') {
      cleanupActiveOverwriteWarningOverlay()
      cleanupActiveOverwriteWarningOverlay = null
    }
  }
  async function runDestructiveOptionWithOverwriteWarningWhenLocalDataExists(
    callbackForNoLocalDataPath,
    callbackForAcknowledgedDataLossPath
  ) {
    const localDataExists = await checkWhetherLocalEncryptedUserDataExists()
    if (!localDataExists) {
      callbackForNoLocalDataPath()
      return
    }
    cleanupActiveOverwriteWarningOverlay = renderOverwriteExistingLocalUserDataWarningOverlay(rootElement, {
      onUserAcknowledgedDataLossAndConfirmedDeletion() {
        dismissActiveOverwriteWarningOverlayIfMounted()
        callbackForAcknowledgedDataLossPath()
      },
      onUserCancelledDestructiveAction() {
        dismissActiveOverwriteWarningOverlayIfMounted()
      }
    })
  }

  function handleCreateLocalUserButtonClick() {
    runDestructiveOptionWithOverwriteWarningWhenLocalDataExists(
      function invokeNoLocalData() {
        if (eventCallbacks && typeof eventCallbacks.onUserChoseCreateNewLocalUser === 'function') {
          eventCallbacks.onUserChoseCreateNewLocalUser()
        }
      },
      function invokeAfterAcknowledgement() {
        if (eventCallbacks && typeof eventCallbacks.onUserChoseCreateNewLocalUserAfterAcknowledgingExistingDataLoss === 'function') {
          eventCallbacks.onUserChoseCreateNewLocalUserAfterAcknowledgingExistingDataLoss()
        }
      }
    )
  }
  createLocalUserButton.addEventListener('click', handleCreateLocalUserButtonClick)

  function handleImportEncryptedFileButtonClick() {
    runDestructiveOptionWithOverwriteWarningWhenLocalDataExists(
      function invokeNoLocalData() {
        if (eventCallbacks && typeof eventCallbacks.onUserChoseImportFromEncryptedFile === 'function') {
          eventCallbacks.onUserChoseImportFromEncryptedFile()
        }
      },
      function invokeAfterAcknowledgement() {
        if (eventCallbacks && typeof eventCallbacks.onUserChoseImportFromEncryptedFileAfterAcknowledgingExistingDataLoss === 'function') {
          eventCallbacks.onUserChoseImportFromEncryptedFileAfterAcknowledgingExistingDataLoss()
        }
      }
    )
  }
  importEncryptedFileButton.addEventListener('click', handleImportEncryptedFileButtonClick)

  function handleImportGoogleDriveButtonClick() {
    runDestructiveOptionWithOverwriteWarningWhenLocalDataExists(
      function invokeNoLocalData() {
        if (eventCallbacks && typeof eventCallbacks.onUserChoseImportFromGoogleDrive === 'function') {
          eventCallbacks.onUserChoseImportFromGoogleDrive()
        }
      },
      function invokeAfterAcknowledgement() {
        if (eventCallbacks && typeof eventCallbacks.onUserChoseImportFromGoogleDriveAfterAcknowledgingExistingDataLoss === 'function') {
          eventCallbacks.onUserChoseImportFromGoogleDriveAfterAcknowledgingExistingDataLoss()
        }
      }
    )
  }
  importGoogleDriveButton.addEventListener('click', handleImportGoogleDriveButtonClick)

  function handleDeleteLocalFilesButtonClick() {
    if (deleteLocalFilesButton.disabled) return
    if (eventCallbacks && typeof eventCallbacks.onUserChoseDeleteLocalFiles === 'function') {
      eventCallbacks.onUserChoseDeleteLocalFiles()
    }
  }
  deleteLocalFilesButton.addEventListener('click', handleDeleteLocalFilesButtonClick)

  function handleBackButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onUserRequestedBack === 'function') {
      eventCallbacks.onUserRequestedBack()
    }
  }
  backButtonElement.addEventListener('click', handleBackButtonClick)

  return function cleanupLoginScreen() {
    createLocalUserButton.removeEventListener('click', handleCreateLocalUserButtonClick)
    localLoginButton.removeEventListener('click', handleLocalLoginButtonClick)
    importEncryptedFileButton.removeEventListener('click', handleImportEncryptedFileButtonClick)
    importGoogleDriveButton.removeEventListener('click', handleImportGoogleDriveButtonClick)
    deleteLocalFilesButton.removeEventListener('click', handleDeleteLocalFilesButtonClick)
    backButtonElement.removeEventListener('click', handleBackButtonClick)
    if (typeof uninstallAutoHidingScrollbarOnLoginOptionsList === 'function') {
      uninstallAutoHidingScrollbarOnLoginOptionsList()
    }
    dismissActiveOverwriteWarningOverlayIfMounted()
    unsubscribeFromActiveFieldChanges()
    passcodeField.destroy()
    stopKeepingCardInView()
    keyboardInstance.destroy()
    keyboardHostElement.remove()
    rootElement.classList.remove('bt-login-screen-shell')
    rootElement.replaceChildren()
  }
}
