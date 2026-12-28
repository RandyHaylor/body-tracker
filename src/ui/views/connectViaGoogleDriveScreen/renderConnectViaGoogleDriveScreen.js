// Renders the Connect Via Google Drive screen — first-time-user OAuth import
// flow. Mirrors v1 src/components/ConnectViaGoogleDrive.vue:
//   1. Sign in with Google (ImportingNewUser context). Loading Google's
//      script and trying again: renderGoogleSignInStep.js.
//   2. List body-tracker backup files in the user's Drive folder.
//   3. Let the user pick a file (with an "older file" warning if not newest).
//   4. Download + persist the chosen encrypted blob into local IndexedDB.
//   5. If the auto-backup checkbox is checked, copy the import-context token
//      into the sync-context slot and invoke onUserOptedInToAutoBackup.
//   6. Always clear the import-context access token at the end of the flow.
//
// View-render-function pattern: returns a cleanup function.

import { signInWithGoogleForImportingNewUserContext } from '../../../auth/signInWithGoogleForImportingNewUserContext.js'
import { copyImportContextAccessTokenIntoSyncContext } from '../../../auth/copyImportContextAccessTokenIntoSyncContext.js'
import { clearStoredGoogleDriveAccessTokenForContext } from '../../../auth/clearStoredGoogleDriveAccessTokenForContext.js'
import { getDeviceSpecificUserSettings } from '../../../persistence/getDeviceSpecificUserSettings.js'
import { listAllBodyTrackerDataFilesInGoogleDriveFolder } from '../../../googleDrive/listAllBodyTrackerDataFilesInGoogleDriveFolder.js'
import { downloadGoogleDriveFileContentByFileId } from '../../../googleDrive/downloadGoogleDriveFileContentByFileId.js'
import { runUserDataStorageTaskExclusively } from '../../../persistence/runUserDataStorageTaskExclusively.js'
import { saveImportedEncryptedUserDataToIndexedDb } from '../../../persistence/saveImportedEncryptedUserDataToIndexedDb.js'
import { renderGoogleSignInStep } from '../../widgets/googleSignInStep/renderGoogleSignInStep.js'
import { installAutoHidingScrollbarBehaviorOnElement } from '../../scrollbar/installAutoHidingScrollbarBehaviorOnElement.js'
import { logProblem } from '../../../logging/logProblem.js'

const STATUS_MESSAGE_AUTHENTICATING_TEXT = 'Authenticating with Google Drive...'
const STATUS_MESSAGE_RETRIEVING_FILES_TEXT = 'Retrieving files...'
const STATUS_MESSAGE_NO_FILES_TEXT = 'No data files found. You need existing data to connect via Google Drive. Hit back to create a new user instead.'
const STATUS_MESSAGE_CONNECTED_TEXT = 'Connected! Select a file to import your data.'
const STATUS_MESSAGE_DOWNLOADING_TEXT = 'Downloading and installing user data file...'
const AUTO_BACKUP_LABEL_TEXT = "Automatically back up to this account's Google Drive"
const BACK_BUTTON_LABEL_TEXT = 'Back'
const ENCRYPTED_FILES_LABEL_TEXT = 'ENCRYPTED DATA FILES ON GOOGLE DRIVE'
const NEWEST_BADGE_LABEL_TEXT = 'Newest'
const OLDER_FILE_WARNING_TITLE_TEXT = 'Older File Selected'
const OLDER_FILE_WARNING_MESSAGE_TEXT = 'You selected an older file. The newest file is usually the one you want. Are you sure you want to use this older version?'
const OLDER_FILE_CONFIRM_BUTTON_LABEL_TEXT = 'Yes, use this file'
const OLDER_FILE_CANCEL_BUTTON_LABEL_TEXT = 'Cancel'

function findNewestFileInDriveFileList(driveFileList) {
  if (!Array.isArray(driveFileList) || driveFileList.length === 0) return null
  return driveFileList.reduce((newestSoFar, candidate) => {
    return new Date(candidate.modifiedTime).getTime() > new Date(newestSoFar.modifiedTime).getTime()
      ? candidate
      : newestSoFar
  })
}

function formatModifiedTimestampForDisplay(isoTimestamp) {
  return new Date(isoTimestamp).toLocaleString()
}

export function renderConnectViaGoogleDriveScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-connect-via-google-drive-screen-shell')

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-connect-via-google-drive-screen-container'
  rootElement.appendChild(screenContainer)

  // Mirrors v1's split-region layout: a scrollable content area on top and
  // a fixed-height action-bar (with the Back button) pinned at the bottom
  // of the screen so it is always visible without overlapping content.
  const scrollableContentRegionElement = ownerDocument.createElement('div')
  scrollableContentRegionElement.className = 'bt-connect-via-google-drive-screen-scrollable-content-region bt-non-displacing-scrollbar'
  screenContainer.appendChild(scrollableContentRegionElement)

  const statusWindowElement = ownerDocument.createElement('div')
  statusWindowElement.className = 'bt-connect-via-google-drive-screen-status-window'
  statusWindowElement.textContent = STATUS_MESSAGE_AUTHENTICATING_TEXT
  scrollableContentRegionElement.appendChild(statusWindowElement)

  const signInStepHostElement = ownerDocument.createElement('div')
  scrollableContentRegionElement.appendChild(signInStepHostElement)

  const autoBackupOptionContainer = ownerDocument.createElement('div')
  autoBackupOptionContainer.className = 'bt-connect-via-google-drive-screen-auto-backup-option'
  scrollableContentRegionElement.appendChild(autoBackupOptionContainer)

  const autoBackupCheckboxElement = ownerDocument.createElement('input')
  autoBackupCheckboxElement.type = 'checkbox'
  autoBackupCheckboxElement.className = 'bt-connect-via-google-drive-screen-auto-backup-checkbox'
  autoBackupCheckboxElement.checked = true
  autoBackupOptionContainer.appendChild(autoBackupCheckboxElement)

  const autoBackupLabelElement = ownerDocument.createElement('label')
  autoBackupLabelElement.className = 'bt-connect-via-google-drive-screen-auto-backup-label'
  autoBackupLabelElement.textContent = AUTO_BACKUP_LABEL_TEXT
  autoBackupOptionContainer.appendChild(autoBackupLabelElement)

  const filesLabelElement = ownerDocument.createElement('p')
  filesLabelElement.className = 'bt-connect-via-google-drive-screen-files-label'
  filesLabelElement.textContent = ENCRYPTED_FILES_LABEL_TEXT
  scrollableContentRegionElement.appendChild(filesLabelElement)

  const fileListContainer = ownerDocument.createElement('div')
  fileListContainer.className = 'bt-connect-via-google-drive-screen-file-list'
  scrollableContentRegionElement.appendChild(fileListContainer)

  const fixedActionBarRegionElement = ownerDocument.createElement('div')
  fixedActionBarRegionElement.className = 'bt-connect-via-google-drive-screen-fixed-action-bar-region bt-fixed-bottom-action-bar'
  screenContainer.appendChild(fixedActionBarRegionElement)

  const backButtonElement = ownerDocument.createElement('button')
  backButtonElement.type = 'button'
  backButtonElement.className = 'bt-connect-via-google-drive-screen-back-button bt-themed-back-button'
  backButtonElement.textContent = BACK_BUTTON_LABEL_TEXT
  fixedActionBarRegionElement.appendChild(backButtonElement)

  const uninstallAutoHidingScrollbarOnContentRegion = installAutoHidingScrollbarBehaviorOnElement(scrollableContentRegionElement)

  // Older-file confirmation overlay (mounted lazily inside rootElement on demand).
  let olderFileOverlayElement = null
  let pendingFileForOlderConfirmation = null
  let viewIsCancelled = false
  let fileButtonsAreDisabled = false

  function updateAllFileButtonsDisabledState() {
    const allFileButtons = fileListContainer.querySelectorAll('.bt-connect-via-google-drive-screen-file-item')
    for (const buttonElement of allFileButtons) {
      buttonElement.disabled = fileButtonsAreDisabled
    }
  }

  function renderFileListItems(driveFileList) {
    fileListContainer.replaceChildren()
    const newestFileInList = findNewestFileInDriveFileList(driveFileList)
    for (const driveFile of driveFileList) {
      const fileItemButton = ownerDocument.createElement('button')
      fileItemButton.type = 'button'
      fileItemButton.className = 'bt-connect-via-google-drive-screen-file-item'
      const isNewestFile = newestFileInList && driveFile.id === newestFileInList.id
      if (isNewestFile) {
        fileItemButton.classList.add('bt-connect-via-google-drive-screen-file-item--newest')
      }
      const fileNameSpan = ownerDocument.createElement('span')
      fileNameSpan.className = 'bt-connect-via-google-drive-screen-file-item-name'
      fileNameSpan.textContent = driveFile.name
      fileItemButton.appendChild(fileNameSpan)
      const fileDateSpan = ownerDocument.createElement('span')
      fileDateSpan.className = 'bt-connect-via-google-drive-screen-file-item-date'
      fileDateSpan.textContent = formatModifiedTimestampForDisplay(driveFile.modifiedTime)
      fileItemButton.appendChild(fileDateSpan)
      if (isNewestFile) {
        const newestBadge = ownerDocument.createElement('span')
        newestBadge.className = 'bt-connect-via-google-drive-screen-newest-badge'
        newestBadge.textContent = NEWEST_BADGE_LABEL_TEXT
        fileItemButton.appendChild(newestBadge)
      }
      fileItemButton.addEventListener('click', () => handleFileItemClick(driveFile, isNewestFile))
      fileListContainer.appendChild(fileItemButton)
    }
    updateAllFileButtonsDisabledState()
  }

  function handleFileItemClick(driveFile, isNewestFile) {
    if (fileButtonsAreDisabled) return
    if (isNewestFile) {
      performImportOfChosenDriveFile(driveFile)
    } else {
      pendingFileForOlderConfirmation = driveFile
      showOlderFileWarningOverlay()
    }
  }

  function showOlderFileWarningOverlay() {
    olderFileOverlayElement = ownerDocument.createElement('div')
    olderFileOverlayElement.className = 'bt-connect-via-google-drive-screen-older-file-overlay bt-pop-up'

    const dialogElement = ownerDocument.createElement('div')
    dialogElement.className = 'bt-connect-via-google-drive-screen-older-file-dialog bt-pop-up-card'
    olderFileOverlayElement.appendChild(dialogElement)

    const titleElement = ownerDocument.createElement('h3')
    titleElement.className = 'bt-connect-via-google-drive-screen-older-file-title'
    titleElement.textContent = OLDER_FILE_WARNING_TITLE_TEXT
    dialogElement.appendChild(titleElement)

    const messageElement = ownerDocument.createElement('p')
    messageElement.className = 'bt-connect-via-google-drive-screen-older-file-message bt-scrolling-content'
    messageElement.textContent = OLDER_FILE_WARNING_MESSAGE_TEXT
    dialogElement.appendChild(messageElement)

    const confirmButton = ownerDocument.createElement('button')
    confirmButton.type = 'button'
    confirmButton.className = 'bt-connect-via-google-drive-screen-older-file-confirm-button'
    confirmButton.textContent = OLDER_FILE_CONFIRM_BUTTON_LABEL_TEXT
    confirmButton.addEventListener('click', handleOlderFileConfirmed)
    const actionBar = ownerDocument.createElement('div')
    actionBar.className = 'bt-connect-via-google-drive-screen-older-file-buttons bt-fixed-bottom-action-bar'
    actionBar.appendChild(confirmButton)

    const cancelButton = ownerDocument.createElement('button')
    cancelButton.type = 'button'
    cancelButton.className = 'bt-connect-via-google-drive-screen-older-file-cancel-button'
    cancelButton.textContent = OLDER_FILE_CANCEL_BUTTON_LABEL_TEXT
    cancelButton.addEventListener('click', handleOlderFileCancelled)
    actionBar.appendChild(cancelButton)
    dialogElement.appendChild(actionBar)

    rootElement.appendChild(olderFileOverlayElement)
  }

  function dismissOlderFileWarningOverlay() {
    if (olderFileOverlayElement) {
      olderFileOverlayElement.remove()
      olderFileOverlayElement = null
    }
  }

  function handleOlderFileConfirmed() {
    const fileToImport = pendingFileForOlderConfirmation
    pendingFileForOlderConfirmation = null
    dismissOlderFileWarningOverlay()
    if (fileToImport) performImportOfChosenDriveFile(fileToImport)
  }

  function handleOlderFileCancelled() {
    pendingFileForOlderConfirmation = null
    dismissOlderFileWarningOverlay()
  }

  async function performImportOfChosenDriveFile(driveFile) {
    fileButtonsAreDisabled = true
    backButtonElement.disabled = true
    updateAllFileButtonsDisabledState()
    statusWindowElement.textContent = STATUS_MESSAGE_DOWNLOADING_TEXT

    let restoredUserData = null
    try {
      const settings = await getDeviceSpecificUserSettings()
      const accessToken = settings ? settings.googleDriveFileImportAccessToken : null
      const fileContentText = await downloadGoogleDriveFileContentByFileId(accessToken, driveFile.id)
      const encryptedRecord = JSON.parse(fileContentText)
      await runUserDataStorageTaskExclusively(() => saveImportedEncryptedUserDataToIndexedDb(encryptedRecord))
      restoredUserData = encryptedRecord
    } catch (importError) {
      logProblem('Importing from Google Drive failed', importError)
      statusWindowElement.textContent = String(importError)
      backButtonElement.disabled = false
      fileButtonsAreDisabled = false
      updateAllFileButtonsDisabledState()
      return
    }

    if (autoBackupCheckboxElement.checked) {
      try {
        await copyImportContextAccessTokenIntoSyncContext()
        if (eventCallbacks && typeof eventCallbacks.onUserOptedInToAutoBackup === 'function') {
          eventCallbacks.onUserOptedInToAutoBackup()
        }
      } catch (autoBackupError) {
        logProblem('The import worked, but turning on automatic backups did not', autoBackupError)
        // Non-fatal: import succeeded, but enabling sync did not.
      }
    }

    await clearStoredGoogleDriveAccessTokenForContext('importingNewUser')

    if (eventCallbacks && typeof eventCallbacks.onImportCompleted === 'function') {
      eventCallbacks.onImportCompleted(restoredUserData)
    }
  }

  function handleBackButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
      eventCallbacks.onCancelled()
    }
  }
  backButtonElement.addEventListener('click', handleBackButtonClick)

  // Kick off the OAuth + list flow.
  const removeSignInStep = renderGoogleSignInStep(signInStepHostElement, { requestSignIn: signInWithGoogleForImportingNewUserContext }, {
    onStatusChanged(statusText) { statusWindowElement.textContent = statusText },
    onSignedIn: listDriveFiles
  })

  async function listDriveFiles() {
    statusWindowElement.textContent = STATUS_MESSAGE_RETRIEVING_FILES_TEXT
    try {
      const settings = await getDeviceSpecificUserSettings()
      const accessToken = settings ? settings.googleDriveFileImportAccessToken : null
      const driveFileList = await listAllBodyTrackerDataFilesInGoogleDriveFolder(accessToken)
      if (viewIsCancelled) return
      renderFileListItems(driveFileList)
      statusWindowElement.textContent = driveFileList.length === 0
        ? STATUS_MESSAGE_NO_FILES_TEXT
        : STATUS_MESSAGE_CONNECTED_TEXT
    } catch (listError) {
      logProblem('The backups on Google Drive could not be listed', listError)
      if (viewIsCancelled) return
      statusWindowElement.textContent = String(listError)
    }
  }

  return function cleanupConnectViaGoogleDriveScreen() {
    viewIsCancelled = true
    removeSignInStep()
    backButtonElement.removeEventListener('click', handleBackButtonClick)
    dismissOlderFileWarningOverlay()
    if (typeof uninstallAutoHidingScrollbarOnContentRegion === 'function') {
      uninstallAutoHidingScrollbarOnContentRegion()
    }
    rootElement.classList.remove('bt-connect-via-google-drive-screen-shell')
    rootElement.replaceChildren()
  }
}
