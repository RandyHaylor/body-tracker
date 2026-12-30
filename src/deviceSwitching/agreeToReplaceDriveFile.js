// The user agreed that the file on Google Drive is replaced by the data on this
// device. That holds for exactly this content: if another device saves meanwhile, the
// next sync asks again.
//   driveFile: see readDriveFileDescription.js
//   keepsCopy: whether it is kept as a permanent copy first

import { changeDriveSyncState } from '../persistence/changeDriveSyncState.js'

export function agreeToReplaceDriveFile(driveFile, { keepsCopy = true } = {}) {
  return changeDriveSyncState({ replacementAgreed: { contentMark: driveFile.contentMark, keepsCopy } })
}
