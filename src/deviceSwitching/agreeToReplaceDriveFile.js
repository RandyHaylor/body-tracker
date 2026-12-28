// The user agreed that the file on Google Drive is replaced by the data on this
// device. That holds for exactly this version: if another device saves meanwhile, the
// next sync asks again.
//   driveFile: { id, version }
//   keepsCopy: whether it is kept as a permanent copy first

import { changeDriveSyncState } from '../persistence/changeDriveSyncState.js'

export function agreeToReplaceDriveFile(driveFile, { keepsCopy = true } = {}) {
  return changeDriveSyncState({ replacementAgreed: { version: driveFile.version, keepsCopy } })
}
