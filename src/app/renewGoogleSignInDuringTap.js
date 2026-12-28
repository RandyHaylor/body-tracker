// Google's access lasts about an hour, and the browser lets Google's window open only
// shortly after a tap. So a tap that needs a sync anyway (login, unlocking, saving) also
// renews the access, if sync is on and the access has run out. Usually the window closes
// by itself at once. Call it within the tap, before anything is waited for.
//
//   applicationState.driveSignInIsPutOff: the user closed the window. It does not come
//     back until the next login or unlocking, or until they ask for a sync.
//   userAsksForSync: they tapped the sync status on Home. Also works with the setting off.
//   onSignedIn: called once the new access is stored
// Resolves when it is over, whatever came of it. If it did not work, the status on Home
// offers the sign-in, as always.

import { signInWithGoogleForEnablingDriveSyncContext } from '../auth/signInWithGoogleForEnablingDriveSyncContext.js'
import { getGoogleDriveBackupStatus, setGoogleDriveBackupStatus } from '../googleDrive/googleDriveBackupStatusState.js'
import { logProblem } from '../logging/logProblem.js'
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'

function checkWhetherAccessHasRunOut({ googleDriveAutoSyncAccessToken, googleDriveAutoSyncAccessTokenRunsOutAt }) {
  return !googleDriveAutoSyncAccessToken || getGoogleDriveBackupStatus() === 'sign_in_needed'
    || Boolean(googleDriveAutoSyncAccessTokenRunsOutAt && googleDriveAutoSyncAccessTokenRunsOutAt <= Date.now())
}

function checkWhetherWindowCanOpen() {
  return Boolean(globalThis.google?.accounts?.oauth2) && navigator.onLine !== false && navigator.userActivation?.isActive !== false
}

export async function renewGoogleSignInDuringTap(applicationState, { onSignedIn, userAsksForSync = false }) {
  const deviceSettings = applicationState?.deviceSpecificSettings
  if (!deviceSettings?.googleDriveSyncEnabled || !checkWhetherAccessHasRunOut(deviceSettings) || !checkWhetherWindowCanOpen()) return
  const isWanted = deviceSettings.googleDriveReconnectsAutomatically !== false && !applicationState.driveSignInIsPutOff
  if (!isWanted && !userAsksForSync) return

  applicationState.driveSignInIsPutOff = true
  try {
    if (!await signInWithGoogleForEnablingDriveSyncContext({ isSigningInAgain: true })) return
    applicationState.driveSignInIsPutOff = false
    applicationState.deviceSpecificSettings = await getDeviceSpecificUserSettings()
    setGoogleDriveBackupStatus('checking')
    onSignedIn()
  } catch (signInError) {
    logProblem('Renewing the sign-in to Google failed', signInError)
    if (signInError.popupIsBlocked) applicationState.driveSignInIsPutOff = false
  }
}
