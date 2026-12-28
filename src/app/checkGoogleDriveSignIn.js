// Finds out whether backups to Drive can work, for the status on Home: Google's
// access token lasts about an hour. Call it whenever the app is opened with the
// passcode. With sync off, Google is not contacted. Changes no setting.
//
// onlyIfAnswerIsOld: for Home, because a token can also run out while the app is
// in use.

import { loadGoogleSignInScript } from '../auth/loadGoogleSignInScript.js'
import { askWhetherGoogleDriveAcceptsToken } from '../googleDrive/askWhetherGoogleDriveAcceptsToken.js'
import { getGoogleDriveBackupStatus, setGoogleDriveBackupStatus } from '../googleDrive/googleDriveBackupStatusState.js'
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'
import { logStep } from '../logging/logStep.js'

const ANSWER_IS_OLD_AFTER_MILLISECONDS = 5 * 60 * 1000

let latestCheckTime = null

function checkAgainWhenOnline() { checkGoogleDriveSignIn() }

// The browser lets Google's window open only shortly after a tap, so its script is
// loaded before that. If it can't load now, the tap loads it.
function askToSignInAgain() {
  setGoogleDriveBackupStatus('sign_in_needed')
  loadGoogleSignInScript().catch(() => {})
}

export async function checkGoogleDriveSignIn({ onlyIfAnswerIsOld = false } = {}) {
  if (onlyIfAnswerIsOld && latestCheckTime !== null && Date.now() - latestCheckTime <= ANSWER_IS_OLD_AFTER_MILLISECONDS) return
  latestCheckTime = Date.now()
  const deviceSettings = await getDeviceSpecificUserSettings()
  if (!deviceSettings || !deviceSettings.googleDriveSyncEnabled) return
  const accessToken = deviceSettings.googleDriveAutoSyncAccessToken
  if (!accessToken) {
    logStep('Drive sync is on, but Google gave no access yet')
    askToSignInAgain()
    return
  }
  // Notices about a backup stay: a good sign-in does not solve them.
  if (['ok', 'no_connection'].includes(getGoogleDriveBackupStatus())) setGoogleDriveBackupStatus('checking')
  logStep('Asking Google Drive whether the sign-in still works')
  const answer = await askWhetherGoogleDriveAcceptsToken(accessToken)
  logStep('Google Drive answered about the sign-in', { 'answer': answer })

  const latestDeviceSettings = await getDeviceSpecificUserSettings()
  const answerIsAboutFormerToken = !latestDeviceSettings || latestDeviceSettings.googleDriveAutoSyncAccessToken !== accessToken
  if (answerIsAboutFormerToken) return
  if (answer === 'refused') {
    askToSignInAgain()
    return
  }
  if (answer === 'unknown') globalThis.addEventListener('online', checkAgainWhenOnline, { once: true })
  if (getGoogleDriveBackupStatus() === 'checking') setGoogleDriveBackupStatus(answer === 'accepted' ? 'ok' : 'no_connection')
}
