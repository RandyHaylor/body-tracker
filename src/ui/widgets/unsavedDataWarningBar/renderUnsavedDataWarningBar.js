// Persistent top-right status pill summarising Google Drive sync state and the
// most-recent export status. Mirrors v1 UnsavedDataWarningBar.vue, plus (v2)
// a notice when the latest automatic Drive backup did not work
// (applicationState.googleDriveBackupStatus). With sync on, a tap on the status calls
// eventCallbacks.onBackupProblemTapped(status), except while it is checking. When all is well it shows when this
// device last synced (applicationState.lastDriveSyncTimestamp). Until that is
// known, or while changes wait, it says so. A tap on the export status calls
// eventCallbacks.onDataStatusTapped. The render is async because it reads
// `checkWhetherUserDataHasUnsavedChangesSinceLastExport` and the device
// settings store. Display logic mirrors v1 lines 32-40 verbatim.

import { checkWhetherUserDataHasUnsavedChangesSinceLastExport } from '../../../persistence/checkWhetherUserDataHasUnsavedChangesSinceLastExport.js'
import { getDeviceSpecificUserSettings } from '../../../persistence/getDeviceSpecificUserSettings.js'
import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { formatClockTime } from '../../formatting/formatClockTime.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'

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
  storage_full: 'GOOGLE STORAGE FULL',
  question_waiting: 'SYNC IS WAITING',
  file_of_other_version: 'SYNC IS WAITING'
}
const NOT_KNOWN_LABEL_TEXTS = {
  checking: 'CHECKING…',
  no_connection: 'NO CONNECTION',
  changes_waiting: 'CHANGES WAITING'
}

// The time for the first 24 hours, then the day (user, 2026-12-29). No line break splits it.
const DAY_MILLISECONDS = 24 * 60 * 60 * 1000

function describeLastSync(lastDriveSyncTimestamp) {
  if (!lastDriveSyncTimestamp) return 'ENABLED'
  const isRecent = Date.now() - new Date(lastDriveSyncTimestamp).getTime() <= DAY_MILLISECONDS
  const momentText = isRecent ? formatClockTime(lastDriveSyncTimestamp) : formatShortCalendarDate(convertIsoTimestampToLocalCalendarDateString(lastDriveSyncTimestamp))
  return 'SYNCED ' + momentText.replace(/\s/g, '\u00a0')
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

  const rowElement = ownerDocument.createElement('div')
  rowElement.className = 'bt-unsaved-data-warning-bar-row'

  const syncLabelElement = ownerDocument.createElement('span')
  syncLabelElement.className = 'bt-unsaved-data-warning-bar-google-drive-sync-label'
  syncLabelElement.textContent = 'GOOGLE DRIVE SYNC'
  rowElement.appendChild(syncLabelElement)

  const backupProblemLabelText = googleDriveSyncEnabled
    ? BACKUP_PROBLEM_LABEL_TEXTS[stateToUse.googleDriveBackupStatus]
    : undefined
  const notKnownLabelText = googleDriveSyncEnabled
    ? NOT_KNOWN_LABEL_TEXTS[stateToUse.googleDriveBackupStatus]
    : undefined
  const canBeTapped = googleDriveSyncEnabled && stateToUse.googleDriveBackupStatus !== 'checking'
  const syncStateElement = ownerDocument.createElement(canBeTapped ? 'button' : 'span')
  syncStateElement.className =
    'bt-unsaved-data-warning-bar-google-drive-sync-state ' +
    (backupProblemLabelText
      ? 'bt-unsaved-data-warning-bar-google-drive-sync-state--problem'
      : notKnownLabelText
      ? 'bt-unsaved-data-warning-bar-google-drive-sync-state--not-known'
      : googleDriveSyncEnabled
      ? 'bt-unsaved-data-warning-bar-google-drive-sync-state--enabled'
      : 'bt-unsaved-data-warning-bar-google-drive-sync-state--disabled')
  syncStateElement.textContent = backupProblemLabelText || notKnownLabelText || (googleDriveSyncEnabled ? describeLastSync(stateToUse.lastDriveSyncTimestamp) : 'DISABLED')
  if (canBeTapped) {
    syncStateElement.type = 'button'
    syncStateElement.addEventListener('click', function handleBackupProblemTapped() {
      if (eventCallbacks && typeof eventCallbacks.onBackupProblemTapped === 'function') eventCallbacks.onBackupProblemTapped(stateToUse.googleDriveBackupStatus)
    })
  }
  rowElement.appendChild(syncStateElement)

  const exportStatusLabelElement = ownerDocument.createElement('span')
  exportStatusLabelElement.className = 'bt-unsaved-data-warning-bar-export-status-label'
  exportStatusLabelElement.textContent = 'DATA EXPORT STATUS'
  rowElement.appendChild(exportStatusLabelElement)

  const statusElement = ownerDocument.createElement('button')
  statusElement.type = 'button'
  statusElement.addEventListener('click', function handleDataStatusTapped() {
    if (eventCallbacks && typeof eventCallbacks.onDataStatusTapped === 'function') eventCallbacks.onDataStatusTapped()
  })
  statusElement.className = 'bt-unsaved-data-warning-bar-status ' + statusModifierClass
  statusElement.textContent = displayLabelText
  rowElement.appendChild(statusElement)

  rootElement.appendChild(rowElement)

  return function cleanupUnsavedDataWarningBar() {
    if (rowElement.parentNode === rootElement) {
      rootElement.removeChild(rowElement)
    }
  }
}
