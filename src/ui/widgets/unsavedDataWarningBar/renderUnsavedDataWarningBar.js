// Persistent top-right status pill summarising Google Drive sync state and the
// most-recent export status. Mirrors v1 UnsavedDataWarningBar.vue, plus (v2)
// a tappable notice when the latest automatic Drive backup did not work
// (applicationState.googleDriveBackupStatus). A tap on the export status calls
// eventCallbacks.onDataStatusTapped. The render is async because it reads
// `checkWhetherUserDataHasUnsavedChangesSinceLastExport` and the device
// settings store. Display logic mirrors v1 lines 32-40 verbatim.

import { checkWhetherUserDataHasUnsavedChangesSinceLastExport } from '../../../persistence/checkWhetherUserDataHasUnsavedChangesSinceLastExport.js'
import { getDeviceSpecificUserSettings } from '../../../persistence/getDeviceSpecificUserSettings.js'

function pickMostRecentExportType(deviceSettings) {
  if (!deviceSettings) return null
  const candidateExportEntries = []
  if (deviceSettings.lastLocalFileExportTimestamp) {
    candidateExportEntries.push({
      exportTypeName: 'file',
      exportTimeMillis: new Date(deviceSettings.lastLocalFileExportTimestamp).getTime()
    })
  }
  if (deviceSettings.lastCsvExportTimestamp) {
    candidateExportEntries.push({
      exportTypeName: 'csv',
      exportTimeMillis: new Date(deviceSettings.lastCsvExportTimestamp).getTime()
    })
  }
  if (deviceSettings.lastGoogleDriveExportTimestamp) {
    candidateExportEntries.push({
      exportTypeName: 'drive',
      exportTimeMillis: new Date(deviceSettings.lastGoogleDriveExportTimestamp).getTime()
    })
  }
  if (candidateExportEntries.length === 0) return null
  candidateExportEntries.sort((leftEntry, rightEntry) => rightEntry.exportTimeMillis - leftEntry.exportTimeMillis)
  return candidateExportEntries[0].exportTypeName
}

const BACKUP_PROBLEM_LABEL_TEXTS = {
  failed: 'BACKUP FAILED',
  sign_in_needed: 'SIGN IN AGAIN',
  passcode_mismatch: 'NEWER BACKUP HAS OTHER PASSCODE'
}

export async function renderUnsavedDataWarningBar(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const stateToUse = applicationState || {}
  const userDataValue = stateToUse.userData || null
  const googleDriveSyncEnabled = Boolean(stateToUse.googleDriveSyncEnabled)

  const unsavedChangesReport = await checkWhetherUserDataHasUnsavedChangesSinceLastExport(userDataValue)
  const deviceSettings = await getDeviceSpecificUserSettings()
  const mostRecentExportTypeName = pickMostRecentExportType(deviceSettings)

  let displayLabelText
  let statusModifierClass
  if (unsavedChangesReport.hasUnsavedChanges) {
    displayLabelText = '⚠ Unsaved changes'
    statusModifierClass = 'bt-unsaved-data-warning-bar-status--warning'
  } else if (mostRecentExportTypeName === 'drive') {
    displayLabelText = '✓ Google Sync'
    statusModifierClass = 'bt-unsaved-data-warning-bar-status--success'
  } else {
    displayLabelText = '✓ Data Exported'
    statusModifierClass = 'bt-unsaved-data-warning-bar-status--success'
  }

  const gridContainer = ownerDocument.createElement('div')
  gridContainer.className = 'bt-unsaved-data-warning-bar-grid'

  const syncLabelElement = ownerDocument.createElement('span')
  syncLabelElement.className = 'bt-unsaved-data-warning-bar-google-drive-sync-label'
  syncLabelElement.textContent = 'GOOGLE DRIVE SYNC'
  gridContainer.appendChild(syncLabelElement)

  const exportStatusLabelElement = ownerDocument.createElement('span')
  exportStatusLabelElement.className = 'bt-unsaved-data-warning-bar-export-status-label'
  exportStatusLabelElement.textContent = 'DATA EXPORT STATUS'
  gridContainer.appendChild(exportStatusLabelElement)

  const backupProblemLabelText = googleDriveSyncEnabled
    ? BACKUP_PROBLEM_LABEL_TEXTS[stateToUse.googleDriveBackupStatus]
    : undefined
  const syncStateElement = ownerDocument.createElement(backupProblemLabelText ? 'button' : 'span')
  syncStateElement.className =
    'bt-unsaved-data-warning-bar-google-drive-sync-state ' +
    (backupProblemLabelText
      ? 'bt-unsaved-data-warning-bar-google-drive-sync-state--problem'
      : googleDriveSyncEnabled
      ? 'bt-unsaved-data-warning-bar-google-drive-sync-state--enabled'
      : 'bt-unsaved-data-warning-bar-google-drive-sync-state--disabled')
  syncStateElement.textContent = backupProblemLabelText || (googleDriveSyncEnabled ? 'ENABLED' : 'DISABLED')
  if (backupProblemLabelText) {
    syncStateElement.type = 'button'
    syncStateElement.addEventListener('click', function handleBackupProblemTapped() {
      if (eventCallbacks && typeof eventCallbacks.onBackupProblemTapped === 'function') eventCallbacks.onBackupProblemTapped()
    })
  }
  gridContainer.appendChild(syncStateElement)

  const statusElement = ownerDocument.createElement('button')
  statusElement.type = 'button'
  statusElement.addEventListener('click', function handleDataStatusTapped() {
    if (eventCallbacks && typeof eventCallbacks.onDataStatusTapped === 'function') eventCallbacks.onDataStatusTapped()
  })
  statusElement.className = 'bt-unsaved-data-warning-bar-status ' + statusModifierClass
  statusElement.textContent = displayLabelText
  gridContainer.appendChild(statusElement)

  rootElement.appendChild(gridContainer)

  return function cleanupUnsavedDataWarningBar() {
    if (gridContainer.parentNode === rootElement) {
      rootElement.removeChild(gridContainer)
    }
  }
}
