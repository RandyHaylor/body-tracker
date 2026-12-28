// Brings this device and Google Drive in step (see syncWithActiveDriveFile.js), if sync
// is on: at login and unlocking, after a saved change, and when the connection or the
// sign-in is back. Never throws. The outcome goes to the status shown on Home, the time
// to applicationState.lastDriveSyncTimestamp, and what the user has to decide to
// applicationState.driveComparison. One sync runs at a time; what is asked for
// meanwhile becomes one more sync, with the latest data.
//   eventCallbacks: { onDataStored(userData): awaited before any other save can start,
//                     onQuestionWaiting(comparison) }
// Resolves to the last result, { status, comparison? }.

import { checkWhetherChangesWait } from '../deviceSwitching/checkWhetherChangesWait.js'
import { syncWithActiveDriveFile } from '../deviceSwitching/syncWithActiveDriveFile.js'
import { getGoogleDriveBackupStatus, setGoogleDriveBackupStatus } from '../googleDrive/googleDriveBackupStatusState.js'
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'
import { readDriveSyncState } from '../persistence/readDriveSyncState.js'
import { loadGoogleSignInScript } from '../auth/loadGoogleSignInScript.js'
import { logProblem } from '../logging/logProblem.js'
import { logStep } from '../logging/logStep.js'

const STATUS_BY_PROBLEM_CODE = { signInNeeded: 'sign_in_needed', storageFull: 'storage_full', noConnection: 'no_connection' }

let runningSync = null
let anotherSyncIsNeeded = false
let latestCallbacks = {}
let waitsForConnection = false

async function syncOnce(applicationState) {
  try {
    return await syncWithActiveDriveFile({ onDataStored: (userData) => latestCallbacks.onDataStored?.(userData) })
  } catch (syncProblem) {
    logProblem('The sync with Google Drive did not work', syncProblem)
    return { status: STATUS_BY_PROBLEM_CODE[syncProblem.code] || 'failed' }
  }
}

function syncAgainWhenOnline(applicationState) {
  if (waitsForConnection) return
  waitsForConnection = true
  globalThis.addEventListener('online', function syncWithConnection() {
    waitsForConnection = false
    if (applicationState.userData) syncWithGoogleDriveInBackground(applicationState, latestCallbacks)
  }, { once: true })
}

// At once, before anything is waited for: "synced" from last time must not stand on
// Home when a sync begins. Notices about a problem stay until there is a result.
function showThatSyncBegins(applicationState) {
  if (!applicationState.deviceSpecificSettings?.googleDriveSyncEnabled) return
  if (['ok', 'no_connection'].includes(getGoogleDriveBackupStatus())) setGoogleDriveBackupStatus('checking')
}

async function syncUntilUpToDate(applicationState) {
  let syncResult
  do {
    anotherSyncIsNeeded = false
    // So that Home never says "synced" while something is still on its way.
    if ((await getDeviceSpecificUserSettings())?.googleDriveSyncEnabled) {
      if (await checkWhetherChangesWait()) setGoogleDriveBackupStatus('changes_waiting')
      else if (['ok', 'no_connection', 'changes_waiting'].includes(getGoogleDriveBackupStatus())) setGoogleDriveBackupStatus('checking')
    }
    syncResult = await syncOnce(applicationState)
    logStep('Sync with Google Drive', { 'result': syncResult.status })
  } while (anotherSyncIsNeeded)

  // Logged out or wiped meanwhile: keep nothing in memory.
  applicationState.driveComparison = applicationState.userData ? syncResult.comparison || null : null
  applicationState.lastDriveSyncTimestamp = (await readDriveSyncState()).lastSyncTimestamp
  if (syncResult.status === 'no_connection') syncAgainWhenOnline(applicationState)
  // The browser lets Google's window open only shortly after a tap, so its script is
  // loaded before that.
  if (syncResult.status === 'sign_in_needed') loadGoogleSignInScript().catch(() => {})
  let shownStatus = ['sync_off', 'nothing_stored'].includes(syncResult.status) ? 'ok' : syncResult.status
  if (shownStatus === 'no_connection' && await checkWhetherChangesWait()) shownStatus = 'changes_waiting'
  runningSync = null
  setGoogleDriveBackupStatus(shownStatus)
  if (syncResult.status === 'question_waiting' && applicationState.driveComparison) latestCallbacks.onQuestionWaiting?.(syncResult.comparison)
  return syncResult
}

export function syncWithGoogleDriveInBackground(applicationState, eventCallbacks = {}) {
  latestCallbacks = eventCallbacks
  showThatSyncBegins(applicationState)
  if (runningSync) {
    anotherSyncIsNeeded = true
    return runningSync
  }
  runningSync = syncUntilUpToDate(applicationState).catch(function reportFailure(unexpectedError) {
    runningSync = null
    logProblem('The sync with Google Drive did not work', unexpectedError)
    setGoogleDriveBackupStatus('failed')
    return { status: 'failed' }
  })
  return runningSync
}
