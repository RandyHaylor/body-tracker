// Backs up to Drive after a saved change, if sync is on (mirrors v1
// runConditionalGoogleDriveBackup). Never throws: the outcome goes to the
// backup status shown on home. One upload runs at a time; changes made
// meanwhile are combined into one more upload of the latest data.

import { uploadEncryptedUserDataIfCriteriaMet } from '../persistence/uploadEncryptedUserDataIfCriteriaMet.js'
import { setGoogleDriveBackupStatus } from '../googleDrive/googleDriveBackupStatusState.js'

let runningBackup = null
let anotherBackupIsNeeded = false

async function runBackupsUntilUpToDate(applicationState, options) {
  do {
    anotherBackupIsNeeded = false
    let backupStatus = 'ok'
    try {
      const uploadResult = await uploadEncryptedUserDataIfCriteriaMet(applicationState.userData, options)
      if (uploadResult.status === 'passcode_mismatch' || uploadResult.status === 'sign_in_needed') {
        backupStatus = uploadResult.status
      }
    } catch (backupError) {
      console.error('Google Drive backup failed:', backupError)
      // Google access tokens expire after about an hour.
      backupStatus = /\b401\b/.test(String(backupError)) ? 'sign_in_needed' : 'failed'
    }
    setGoogleDriveBackupStatus(backupStatus)
  } while (anotherBackupIsNeeded)
  runningBackup = null
}

export function backUpUserDataToGoogleDriveInBackground(applicationState, options) {
  if (runningBackup) {
    anotherBackupIsNeeded = true
    return runningBackup
  }
  runningBackup = runBackupsUntilUpToDate(applicationState, options)
  return runningBackup
}
