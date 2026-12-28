// Renders the Enable Google Drive Sync screen. Mirrors v1
// src/components/EnableGoogleDriveSync.vue:
//   1. signOutOfGoogleDriveSession() to clear any cached account.
//   2. signInWithGoogleForEnablingDriveSyncContext() — forces select_account
//      (the prompt is set inside the auth module itself; not duplicated here).
//      Loading Google's script and trying again: renderGoogleSignInStep.js.
//   3. Persist googleDriveSyncEnabled = true in device settings.
//   4. Read the encrypted user-data record from IndexedDB, serialize, upload
//      it to the user's Drive folder via uploadEncryptedUserDataBlobToGoogleDriveFolder.
//   5. List the Drive folder; if the only file present is the just-uploaded
//      one, show the success message; otherwise invite the user to merge an
//      older backup (clicking a non-newest file stashes its decrypted-text
//      blob via stashIncomingEncryptedUserDataBlobForLaterPasscodeUnlock and
//      navigates onwards — but in v2 that navigation happens via a callback;
//      here we expose a Back button + a successful-enable callback. The
//      merge sub-flow is the responsibility of the orchestrator, which can
//      route to UnlockMergeScreen after we set up the stash).
//
// View-render-function pattern.

import { signOutOfGoogleDriveSession } from '../../../auth/signOutOfGoogleDriveSession.js'
import { signInWithGoogleForEnablingDriveSyncContext } from '../../../auth/signInWithGoogleForEnablingDriveSyncContext.js'
import { clearStoredGoogleDriveAccessTokenForContext } from '../../../auth/clearStoredGoogleDriveAccessTokenForContext.js'
import { getDeviceSpecificUserSettings } from '../../../persistence/getDeviceSpecificUserSettings.js'
import { saveDeviceSpecificUserSettings } from '../../../persistence/saveDeviceSpecificUserSettings.js'
import { listAllBodyTrackerDataFilesInGoogleDriveFolder } from '../../../googleDrive/listAllBodyTrackerDataFilesInGoogleDriveFolder.js'
import { uploadEncryptedUserDataIfCriteriaMet } from '../../../persistence/uploadEncryptedUserDataIfCriteriaMet.js'
import { setGoogleDriveBackupStatus } from '../../../googleDrive/googleDriveBackupStatusState.js'
import { downloadGoogleDriveFileContentByFileId } from '../../../googleDrive/downloadGoogleDriveFileContentByFileId.js'
import { renderGoogleSignInStep } from '../../widgets/googleSignInStep/renderGoogleSignInStep.js'
import { stashIncomingEncryptedUserDataBlobForLaterPasscodeUnlock } from '../../../persistence/stashIncomingEncryptedUserDataBlobForLaterPasscodeUnlock.js'
import { logProblem } from '../../../logging/logProblem.js'
import { logStep } from '../../../logging/logStep.js'

const STATUS_MESSAGE_AUTHENTICATING_TEXT = 'Authenticating with Google Drive...'
const STATUS_MESSAGE_FAILED_TO_ENABLE_SYNC_TEXT = 'Failed to enable sync'
const STATUS_MESSAGE_FAILED_TO_UPLOAD_TEXT = 'Failed to upload file, sync not enabled'
const STATUS_MESSAGE_SUCCESS_ONLY_FILE_TEXT = 'CONGRATS! Your encrypted data is automatically being backed up to your personal google drive.'
const STATUS_MESSAGE_SUCCESS_WITH_OTHERS_TEXT = "Your data is saved! Since other files were found, you have the option to click on one and merge it with your current data file. Exact duplicate entries will be deleted."
const STATUS_MESSAGE_NEWER_BACKUP_MERGED_TEXT = 'A newer backup was found on Google Drive and merged with your data. The combined data is now saved to your Google Drive.'
const STATUS_MESSAGE_NEWER_BACKUP_OTHER_PASSCODE_TEXT = 'Sync not enabled. Google Drive has a newer backup that was made with a different passcode, so it cannot be combined with your data here.'
const STATUS_MESSAGE_FAILED_TO_FETCH_FILES_TEXT = 'Failed to fetch files. Hit back to try again.'
const BACK_BUTTON_LABEL_TEXT = 'Back'
const ENCRYPTED_FILES_LABEL_TEXT = 'ENCRYPTED DATA FILES ON GOOGLE DRIVE'
const NEWEST_BADGE_LABEL_TEXT = 'Newest'
const JUST_UPLOADED_BADGE_LABEL_TEXT = 'Just Uploaded'
const OLDER_FILE_WARNING_TITLE_TEXT = 'Are you SURE?'
const OLDER_FILE_WARNING_MESSAGE_TEXT = 'This is only to join new local data you created with an old backup. If you already have all data locally, do not proceed.'
const OLDER_FILE_CONFIRM_BUTTON_LABEL_TEXT = 'Proceed'
const OLDER_FILE_CANCEL_BUTTON_LABEL_TEXT = 'Cancel'
function findNewestFileInDriveFileList(driveFileList) {
  if (!Array.isArray(driveFileList) || driveFileList.length === 0) return null
  return driveFileList.reduce((newestSoFar, candidate) => {
    return new Date(candidate.modifiedTime).getTime() > new Date(newestSoFar.modifiedTime).getTime()
      ? candidate
      : newestSoFar
  })
}

export function renderEnableGoogleDriveSyncScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-enable-google-drive-sync-screen-shell')

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-enable-google-drive-sync-screen-container'
  rootElement.appendChild(screenContainer)

  // Split-region layout: scrollable content above, fixed action bar below.
  const scrollableContentRegionElement = ownerDocument.createElement('div')
  scrollableContentRegionElement.className = 'bt-enable-google-drive-sync-screen-scrollable-content-region bt-non-displacing-scrollbar'
  screenContainer.appendChild(scrollableContentRegionElement)

  const statusWindowElement = ownerDocument.createElement('div')
  statusWindowElement.className = 'bt-enable-google-drive-sync-screen-status-window'
  statusWindowElement.textContent = STATUS_MESSAGE_AUTHENTICATING_TEXT
  scrollableContentRegionElement.appendChild(statusWindowElement)

  const signInStepHostElement = ownerDocument.createElement('div')
  scrollableContentRegionElement.appendChild(signInStepHostElement)

  const filesLabelElement = ownerDocument.createElement('p')
  filesLabelElement.className = 'bt-enable-google-drive-sync-screen-files-label'
  filesLabelElement.textContent = ENCRYPTED_FILES_LABEL_TEXT
  filesLabelElement.style.display = 'none'
  scrollableContentRegionElement.appendChild(filesLabelElement)

  const fileListContainer = ownerDocument.createElement('div')
  fileListContainer.className = 'bt-enable-google-drive-sync-screen-file-list'
  scrollableContentRegionElement.appendChild(fileListContainer)

  const fixedActionBarRegionElement = ownerDocument.createElement('div')
  fixedActionBarRegionElement.className = 'bt-enable-google-drive-sync-screen-fixed-action-bar-region bt-fixed-bottom-action-bar'
  screenContainer.appendChild(fixedActionBarRegionElement)

  const backButtonElement = ownerDocument.createElement('button')
  backButtonElement.type = 'button'
  backButtonElement.className = 'bt-enable-google-drive-sync-screen-back-button bt-themed-back-button'
  backButtonElement.textContent = BACK_BUTTON_LABEL_TEXT
  fixedActionBarRegionElement.appendChild(backButtonElement)

  let olderFileOverlayElement = null
  let pendingFileForOlderConfirmation = null
  let viewIsCancelled = false
  let justUploadedFileName = null
  let newerBackupWasMerged = false
  let removeSignInStep = null

  function dismissOlderFileWarningOverlay() {
    if (olderFileOverlayElement) {
      olderFileOverlayElement.remove()
      olderFileOverlayElement = null
    }
  }

  function renderFileListItems(driveFileList) {
    fileListContainer.replaceChildren()
    if (driveFileList.length === 0) {
      filesLabelElement.style.display = 'none'
      return
    }
    filesLabelElement.style.display = ''
    const newestFile = findNewestFileInDriveFileList(driveFileList)
    for (const driveFile of driveFileList) {
      const fileItemButton = ownerDocument.createElement('button')
      fileItemButton.type = 'button'
      fileItemButton.className = 'bt-enable-google-drive-sync-screen-file-item'

      const isJustUploadedFile = justUploadedFileName && driveFile.name === justUploadedFileName
      const isNewestFile = newestFile && driveFile.id === newestFile.id

      if (isJustUploadedFile) {
        fileItemButton.classList.add('bt-enable-google-drive-sync-screen-file-item--current-sync')
        fileItemButton.disabled = true
      } else if (isNewestFile) {
        fileItemButton.classList.add('bt-enable-google-drive-sync-screen-file-item--newest')
      }

      const fileNameSpan = ownerDocument.createElement('span')
      fileNameSpan.className = 'bt-enable-google-drive-sync-screen-file-item-name'
      fileNameSpan.textContent = driveFile.name
      fileItemButton.appendChild(fileNameSpan)

      const fileDateSpan = ownerDocument.createElement('span')
      fileDateSpan.className = 'bt-enable-google-drive-sync-screen-file-item-date'
      fileDateSpan.textContent = new Date(driveFile.modifiedTime).toLocaleString()
      fileItemButton.appendChild(fileDateSpan)

      if (isJustUploadedFile) {
        const justUploadedBadge = ownerDocument.createElement('span')
        justUploadedBadge.className = 'bt-enable-google-drive-sync-screen-just-uploaded-badge'
        justUploadedBadge.textContent = JUST_UPLOADED_BADGE_LABEL_TEXT
        fileItemButton.appendChild(justUploadedBadge)
      } else if (isNewestFile) {
        const newestBadge = ownerDocument.createElement('span')
        newestBadge.className = 'bt-enable-google-drive-sync-screen-newest-badge'
        newestBadge.textContent = NEWEST_BADGE_LABEL_TEXT
        fileItemButton.appendChild(newestBadge)
      }

      if (!isJustUploadedFile) {
        fileItemButton.addEventListener('click', () => handleFileItemClick(driveFile))
      }
      fileListContainer.appendChild(fileItemButton)
    }
  }

  function handleFileItemClick(driveFile) {
    pendingFileForOlderConfirmation = driveFile
    showOlderFileWarningOverlay()
  }

  function showOlderFileWarningOverlay() {
    olderFileOverlayElement = ownerDocument.createElement('div')
    olderFileOverlayElement.className = 'bt-enable-google-drive-sync-screen-older-file-overlay bt-pop-up'

    const dialogElement = ownerDocument.createElement('div')
    dialogElement.className = 'bt-enable-google-drive-sync-screen-older-file-dialog bt-pop-up-card'
    olderFileOverlayElement.appendChild(dialogElement)

    const titleElement = ownerDocument.createElement('h3')
    titleElement.className = 'bt-enable-google-drive-sync-screen-older-file-title'
    titleElement.textContent = OLDER_FILE_WARNING_TITLE_TEXT
    dialogElement.appendChild(titleElement)

    const messageElement = ownerDocument.createElement('p')
    messageElement.className = 'bt-enable-google-drive-sync-screen-older-file-message bt-scrolling-content'
    messageElement.textContent = OLDER_FILE_WARNING_MESSAGE_TEXT
    dialogElement.appendChild(messageElement)

    const confirmButton = ownerDocument.createElement('button')
    confirmButton.type = 'button'
    confirmButton.className = 'bt-enable-google-drive-sync-screen-older-file-confirm-button'
    confirmButton.textContent = OLDER_FILE_CONFIRM_BUTTON_LABEL_TEXT
    confirmButton.addEventListener('click', handleOlderFileConfirmed)
    const actionBar = ownerDocument.createElement('div')
    actionBar.className = 'bt-enable-google-drive-sync-screen-older-file-buttons bt-fixed-bottom-action-bar'
    actionBar.appendChild(confirmButton)

    const cancelButton = ownerDocument.createElement('button')
    cancelButton.type = 'button'
    cancelButton.className = 'bt-enable-google-drive-sync-screen-older-file-cancel-button'
    cancelButton.textContent = OLDER_FILE_CANCEL_BUTTON_LABEL_TEXT
    cancelButton.addEventListener('click', handleOlderFileCancelled)
    actionBar.appendChild(cancelButton)
    dialogElement.appendChild(actionBar)

    rootElement.appendChild(olderFileOverlayElement)
  }

  async function handleOlderFileConfirmed() {
    const fileToStash = pendingFileForOlderConfirmation
    pendingFileForOlderConfirmation = null
    dismissOlderFileWarningOverlay()
    if (!fileToStash) return
    try {
      const settings = await getDeviceSpecificUserSettings()
      const accessToken = settings ? settings.googleDriveAutoSyncAccessToken : null
      const fileContentText = await downloadGoogleDriveFileContentByFileId(accessToken, fileToStash.id)
      const incomingEncryptedRecord = JSON.parse(fileContentText)
      await stashIncomingEncryptedUserDataBlobForLaterPasscodeUnlock(incomingEncryptedRecord)
      if (eventCallbacks && typeof eventCallbacks.onIncomingDriveBackupStashed === 'function') {
        eventCallbacks.onIncomingDriveBackupStashed()
      }
    } catch (downloadError) {
      logProblem('The older backup could not be downloaded', downloadError)
      statusWindowElement.textContent = 'Failed to download file. Please try again.'
    }
  }

  function handleOlderFileCancelled() {
    pendingFileForOlderConfirmation = null
    dismissOlderFileWarningOverlay()
  }

  function handleBackButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
      eventCallbacks.onCancelled()
    }
  }
  backButtonElement.addEventListener('click', handleBackButtonClick)

  ;(async () => {
    await signOutOfGoogleDriveSession()
    if (viewIsCancelled) return
    removeSignInStep = renderGoogleSignInStep(signInStepHostElement, { requestSignIn: signInWithGoogleForEnablingDriveSyncContext }, {
      onStatusChanged(statusText) { statusWindowElement.textContent = statusText },
      onSignedIn: turnOnSync
    })
  })()

  async function turnOnSync() {
    // Mark sync enabled in device settings.
    let settings
    try {
      settings = await getDeviceSpecificUserSettings()
      if (!settings) settings = {}
      settings.googleDriveSyncEnabled = true
      await saveDeviceSpecificUserSettings(settings)
    } catch (settingsError) {
      logProblem('Turning on Google Drive sync failed', settingsError)
      statusWindowElement.textContent = STATUS_MESSAGE_FAILED_TO_ENABLE_SYNC_TEXT
      return
    }
    if (viewIsCancelled) return

    // Delegate the encrypted-record upload to the verbose-named facade,
    // which composes the IndexedDB read, JSON serialization, Drive upload,
    // and lastGoogleDriveExportTimestamp/currentFileName persistence.
    let failureStatusMessageText = STATUS_MESSAGE_FAILED_TO_UPLOAD_TEXT
    try {
      const userDataForFacade = (applicationState && applicationState.userData)
        ? applicationState.userData
        : { lastChangedTimestamp: new Date().toISOString() }
      const uploadResult = await uploadEncryptedUserDataIfCriteriaMet(userDataForFacade, {
        uploadEvenIfAlreadyBackedUp: true,
        // The merge wrote to storage, so the in-memory copy must be
        // refreshed. Runs even if the user already left this screen.
        async onNewerBackupMerged() {
          newerBackupWasMerged = true
          if (eventCallbacks && typeof eventCallbacks.onStoredUserDataMayHaveChanged === 'function') {
            await eventCallbacks.onStoredUserDataMayHaveChanged()
          }
        }
      })
      logStep('First backup after turning on sync', { 'result': uploadResult.status })
      if (uploadResult.status !== 'uploaded') {
        if (uploadResult.status === 'passcode_mismatch') failureStatusMessageText = STATUS_MESSAGE_NEWER_BACKUP_OTHER_PASSCODE_TEXT
        throw new Error('Upload skipped: ' + uploadResult.status)
      }
      justUploadedFileName = uploadResult.fileName
      setGoogleDriveBackupStatus('ok')
      // Refresh in-memory settings so subsequent file-listing uses the
      // facade-persisted values (currentFileName + access token are unchanged
      // for the listing call below; we only need the existing access token).
    } catch (uploadError) {
      logProblem('The first backup did not work, so sync is turned off again', uploadError)
      // Roll back: clear sync flag.
      try {
        if (settings) {
          settings.googleDriveSyncEnabled = false
          await saveDeviceSpecificUserSettings(settings)
        }
        await clearStoredGoogleDriveAccessTokenForContext('enablingDriveSync')
      } catch (rollbackError) {
        logProblem('Turning sync off again failed', rollbackError)
        // Best effort.
      }
      statusWindowElement.textContent = failureStatusMessageText
      if (eventCallbacks && typeof eventCallbacks.onSyncDisabled === 'function') {
        eventCallbacks.onSyncDisabled()
      }
      return
    }

    logStep('Google Drive sync is on')
    // Sync is on from here, whether or not the file listing below works.
    if (eventCallbacks && typeof eventCallbacks.onSyncEnabledSuccessfully === 'function') {
      eventCallbacks.onSyncEnabledSuccessfully()
    }
    if (viewIsCancelled) return

    // List the folder and render results.
    try {
      const accessToken = settings.googleDriveAutoSyncAccessToken
      const driveFileList = await listAllBodyTrackerDataFilesInGoogleDriveFolder(accessToken)
      if (viewIsCancelled) return
      renderFileListItems(driveFileList)
      if (newerBackupWasMerged) {
        statusWindowElement.textContent = STATUS_MESSAGE_NEWER_BACKUP_MERGED_TEXT
      } else if (driveFileList.length <= 1) {
        statusWindowElement.textContent = STATUS_MESSAGE_SUCCESS_ONLY_FILE_TEXT
      } else {
        statusWindowElement.textContent = STATUS_MESSAGE_SUCCESS_WITH_OTHERS_TEXT
      }
    } catch (listError) {
      logProblem('The backups on Google Drive could not be listed', listError)
      if (viewIsCancelled) return
      statusWindowElement.textContent = STATUS_MESSAGE_FAILED_TO_FETCH_FILES_TEXT
    }
  }

  return function cleanupEnableGoogleDriveSyncScreen() {
    viewIsCancelled = true
    if (removeSignInStep) removeSignInStep()
    backButtonElement.removeEventListener('click', handleBackButtonClick)
    dismissOlderFileWarningOverlay()
    rootElement.classList.remove('bt-enable-google-drive-sync-screen-shell')
    rootElement.replaceChildren()
  }
}
