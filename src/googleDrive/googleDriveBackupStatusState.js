// AUTHORIZED: multiple exports around one private piece of module state, the
// state cell pattern of src/logging/applicationLogEntryStoreState.js.
//
// Outcome of the latest automatic Drive backup:
//   'ok' | 'failed' | 'sign_in_needed' | 'passcode_mismatch'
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
