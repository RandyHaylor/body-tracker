// Google's access lasts about an hour, and the browser lets Google's window open only
// shortly after a tap. So every tap (renewGoogleSignInAtEveryTap.js) renews the access, if
// sync is on and the access has run out. Usually the window closes
// by itself at once. Call it within the tap, before anything is waited for.
//
// If the window is blocked or closed, the next tap tries again (user, 2026-12-30).
//   applicationState.driveSignInIsOpen: Google's window is open, or the overlay that opens
//     it, so no other one is opened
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

// Google does not always say that its window is gone. Whoever is back in the app is done with it.
function callOnceUserIsBack(noteReturn) {
  function noteIfVisible() { if (document.visibilityState === 'visible') noteReturn() }
  globalThis.addEventListener('focus', noteReturn)
  document.addEventListener('visibilitychange', noteIfVisible)
  return function stopWaiting() {
    globalThis.removeEventListener('focus', noteReturn)
    document.removeEventListener('visibilitychange', noteIfVisible)
  }
}

export async function renewGoogleSignInDuringTap(applicationState, { onSignedIn, userAsksForSync = false }) {
  const deviceSettings = applicationState?.deviceSpecificSettings
  if (!deviceSettings?.googleDriveSyncEnabled || !checkWhetherAccessHasRunOut(deviceSettings)) return
  if (applicationState.driveSignInIsOpen) return
  if (deviceSettings.googleDriveReconnectsAutomatically === false && !userAsksForSync) return
  if (!checkWhetherGoogleWindowCanOpen()) {
    // For the next tap.
    loadGoogleSignInScript().catch(() => {})
    return
  }

  applicationState.driveSignInIsOpen = true
  const allowNextTry = () => { applicationState.driveSignInIsOpen = false }
  const stopWaiting = callOnceUserIsBack(allowNextTry)
  try {
    if (!await signInWithGoogleForEnablingDriveSyncContext({ isSigningInAgain: true })) return
    applicationState.deviceSpecificSettings = await getDeviceSpecificUserSettings()
    setGoogleDriveBackupStatus('checking')
    onSignedIn()
  } catch (signInError) {
    logProblem('Renewing the sign-in to Google failed', signInError)
  } finally {
    stopWaiting()
    allowNextTry()
  }
}
