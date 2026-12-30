// "Import from Google Drive" at the first start: signs in, then the caller looks
// for the person's data. Backups to choose from appear only if there is no
// current data. The checkbox is v1's: whether to sync from then on.
//
// Signature: renderConnectViaGoogleDriveScreen(rootElement, applicationState, eventCallbacks)
//   eventCallbacks: { onSignedIn({ showStatus, showBackups, syncIsWanted }),
//                     onBackupChosen(backup), onCancelled() }
//     showStatus: 'checking' | 'saving' | 'syncIsOn' | 'noData' | 'failed' (offers to
//     try again, which calls onSignedIn once more), 'otherVersion' | 'notADataFile'
//     (a chosen backup can't be used; another one can be chosen)
//     showBackups([{ id, kind, calendarDate }], statusName?), newest first. statusName:
//     'backups' or 'severalFiles'
//     syncIsWanted(): whether the checkbox is ticked
// Returns a cleanup function.

import { signInWithGoogleForImportingNewUserContext } from '../../../auth/signInWithGoogleForImportingNewUserContext.js'
import { DATA_FILE_PROBLEM_TEXTS } from '../../dataFileProblemTexts.js'
import { renderBackupList } from '../../widgets/backupList/renderBackupList.js'
import { renderGoogleSignInStep } from '../../widgets/googleSignInStep/renderGoogleSignInStep.js'

const CONNECTING_TEXT = 'Authenticating with Google Drive...'
const STATUS_TEXTS = {
  ...DATA_FILE_PROBLEM_TEXTS,
  checking: 'Looking for your data on Google Drive...',
  saving: 'Downloading and installing user data file...',
  syncIsOn: 'Your data is on this device.',
  noData: 'No data files found. You need existing data to connect via Google Drive. Hit back to create a new user instead.',
  failed: 'Your data could not be loaded. Please try again.',
  backups: 'Your current data was not found on Google Drive, but these backups were. Select one to import your data.',
  severalFiles: 'There is more than one data file on Google Drive. Select the one to use.'
}
const AUTO_BACKUP_LABEL_TEXT = "Automatically back up to this account's Google Drive"

export function renderConnectViaGoogleDriveScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  rootElement.replaceChildren()
  let isClosed = false

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const contentElement = appendElement(rootElement, 'div', 'bt-connect-via-google-drive-screen-content bt-scrolling-content')
  const statusElement = appendElement(contentElement, 'div', 'bt-connect-via-google-drive-screen-status-window', CONNECTING_TEXT)
  statusElement.setAttribute('role', 'status')
  const signInElement = appendElement(contentElement, 'div', '')
  const optionElement = appendElement(contentElement, 'label', 'bt-connect-via-google-drive-screen-auto-backup-option')
  const checkboxElement = appendElement(optionElement, 'input', 'bt-connect-via-google-drive-screen-auto-backup-checkbox')
  checkboxElement.type = 'checkbox'
  checkboxElement.checked = true
  appendElement(optionElement, 'span', '', AUTO_BACKUP_LABEL_TEXT)
  const backupsElement = appendElement(contentElement, 'div', '')

  const actionBar = appendElement(rootElement, 'div', 'bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-connect-via-google-drive-screen-back-button bt-themed-back-button', 'Back')
    .addEventListener('click', () => eventCallbacks.onCancelled())
  const tryAgainButton = appendElement(actionBar, 'button', 'bt-drive-screen-main-button bt-cycle-setup-forward-button', 'Try Again')
  tryAgainButton.hidden = true

  function showStatus(statusName) {
    if (isClosed) return
    statusElement.textContent = STATUS_TEXTS[statusName]
    tryAgainButton.hidden = statusName !== 'failed'
    if (statusName === 'checking') backupsElement.replaceChildren()
    for (const oneButton of backupsElement.querySelectorAll('button')) oneButton.disabled = statusName === 'saving'
  }
  function showBackups(backups, statusName = 'backups') {
    if (isClosed) return
    showStatus(statusName)
    backupsElement.replaceChildren()
    renderBackupList(backupsElement, { backups }, { onBackupChosen(oneBackup) { eventCallbacks.onBackupChosen(oneBackup) } })
  }
  function reportSignedIn() {
    showStatus('checking')
    eventCallbacks.onSignedIn({ showStatus, showBackups, syncIsWanted: () => checkboxElement.checked })
  }
  tryAgainButton.addEventListener('click', reportSignedIn)

  const removeSignInStep = renderGoogleSignInStep(signInElement, { requestSignIn: signInWithGoogleForImportingNewUserContext }, {
    onStatusChanged(statusText) { statusElement.textContent = statusText },
    onSignedIn: reportSignedIn
  })

  return function cleanupConnectViaGoogleDriveScreen() {
    isClosed = true
    removeSignInStep()
    rootElement.replaceChildren()
  }
}
