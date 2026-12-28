// AUTHORIZED: multiple exports around one private piece of module state, the
// state cell pattern of src/logging/applicationLogEntryStoreState.js.
//
// Whether sync works, from the latest sync or the latest check of the
// Google sign-in (src/app/checkGoogleDriveSignIn.js):
//   'ok' | 'failed' | 'sign_in_needed' | 'storage_full'
//   'question_waiting'       the user has to decide something about the data on Drive
//   'file_of_other_version'  the file there was saved by another version of the app
//   'changes_waiting'        saved on this device, not on Drive yet
//   'checking'       the answer is not there yet
//   'no_connection'  Google gave no answer, so it is not known
// Subscribers are told after every attempt, even if the status is unchanged,
// because a finished upload also changes the export status on home.

let latestBackupStatus = 'ok'
const backupStatusSubscribers = new Set()

export function getGoogleDriveBackupStatus() {
  return latestBackupStatus
}

export function setGoogleDriveBackupStatus(newBackupStatus) {
  latestBackupStatus = newBackupStatus
  for (const subscriberCallback of backupStatusSubscribers) subscriberCallback()
}

export function subscribeToGoogleDriveBackupStatus(subscriberCallback) {
  backupStatusSubscribers.add(subscriberCallback)
  return function unsubscribeFromGoogleDriveBackupStatus() {
    backupStatusSubscribers.delete(subscriberCallback)
  }
}
