// Google's access lasts about an hour, and the browser lets Google's window open only
// shortly after a tap. So every tap (renewGoogleSignInAtEveryTap.js) renews the access, if
// sync is on and the access has run out. Usually the window closes
// by itself at once. Call it within the tap, before anything is waited for.
//
// Every tap opens the window again, whatever became of the one before (user, 2026-12-31):
// Google's script gives it the same name each time, so the browser uses an open one again.
//   applicationState.tapNumber, driveSignInTapNumber: the latest tap, counted in
//     renewGoogleSignInAtEveryTap.js, and the one that opened the window last. One tap can ask
//     for it twice, as when it also saves something.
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
  const tapNumber = applicationState.tapNumber ?? 0
  if (applicationState.driveSignInTapNumber === tapNumber) return
  if (deviceSettings.googleDriveReconnectsAutomatically === false && !userAsksForSync) return
  if (!checkWhetherGoogleWindowCanOpen()) {
    // For the next tap.
    loadGoogleSignInScript().catch(() => {})
    return
  }

  applicationState.driveSignInTapNumber = tapNumber
  try {
    if (!await signInWithGoogleForEnablingDriveSyncContext({ isSigningInAgain: true })) return
    applicationState.deviceSpecificSettings = await getDeviceSpecificUserSettings()
    setGoogleDriveBackupStatus('checking')
    onSignedIn()
  } catch (signInError) {
    logProblem('Renewing the sign-in to Google failed', signInError)
  }
}
