// This device no longer expects a certain file on Google Drive: sync is turned on anew,
// or the file is gone and the user wants a new one. The next sync takes the active
// file that is there, or makes one.

import { changeDriveSyncState } from '../persistence/changeDriveSyncState.js'

export function forgetActiveDriveFile() {
  return changeDriveSyncState({ fileId: null, uploadTimestamps: [], contentOnDrive: null, recordOnDrive: null, replacementAgreed: null, filesToOffer: [] })
}
