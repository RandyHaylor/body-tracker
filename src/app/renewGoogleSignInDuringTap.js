// Google's access lasts about an hour, and the browser lets Google's window open only
// shortly after a tap. So every tap (renewGoogleSignInAtEveryTap.js) renews the access, if
// sync is on and the access has run out. Usually the window closes
// by itself at once. Call it within the tap, before anything is waited for.
//
//   applicationState.driveSignInIsPutOff: the user closed the window, or the browser
//     blocked it. It does not come back until the next login or unlocking, or until they ask for a sync.
//   userAsksForSync: they tapped the sync status on Home. Also works with the setting off.
//   onSignedIn: called once the new access is stored
// Resolves when it is over, whatever came of it. If it did not work, the status on Home
// offers the sign-in, as always.

import { loadGoogleSignInScript } from '../auth/loadGoogleSignInScript.js'
import { signInWithGoogleForEnablingDriveSyncContext } from '../auth/signInWithGoogleForEnablingDriveSyncContext.js'
import { getGoogleDriveBackupStatus, setGoogleDriveBackupStatus } from '../googleDrive/googleDriveBackupStatusState.js'
import { logProblem } from '../logging/logProblem.js'
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'
import { checkWhetherGoogleWindowCanOpen } from './checkWhetherGoogleWindowCanOpen.js'

function checkWhetherAccessHasRunOut({ googleDriveAutoSyncAccessToken, googleDriveAutoSyncAccessTokenRunsOutAt }) {
  return !googleDriveAutoSyncAccessToken || getGoogleDriveBackupStatus() === 'sign_in_needed'
    || Boolean(googleDriveAutoSyncAccessTokenRunsOutAt && googleDriveAutoSyncAccessTokenRunsOutAt <= Date.now())
}

export async function renewGoogleSignInDuringTap(applicationState, { onSignedIn, userAsksForSync = false }) {
  const deviceSettings = applicationState?.deviceSpecificSettings
  if (!deviceSettings?.googleDriveSyncEnabled || !checkWhetherAccessHasRunOut(deviceSettings)) return
  const isWanted = deviceSettings.googleDriveReconnectsAutomatically !== false && !applicationState.driveSignInIsPutOff
  if (!isWanted && !userAsksForSync) return
  if (!checkWhetherGoogleWindowCanOpen()) {
    // For the next tap.
    loadGoogleSignInScript().catch(() => {})
    return
  }

  applicationState.driveSignInIsPutOff = true
  try {
    if (!await signInWithGoogleForEnablingDriveSyncContext({ isSigningInAgain: true })) return
    applicationState.driveSignInIsPutOff = false
    applicationState.deviceSpecificSettings = await getDeviceSpecificUserSettings()
    setGoogleDriveBackupStatus('checking')
    onSignedIn()
  } catch (signInError) {
    logProblem('Renewing the sign-in to Google failed', signInError)
  }
}
