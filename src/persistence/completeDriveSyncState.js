// What this device knows about its sync with Google Drive, with all fields:
//   fileId, version     the active file, and the last version of it that this device
//                       has seen or saved. Only both together name a version
//   lastSyncTimestamp   when this device was last in step with Drive
//   formerSalts         the salts its data had before, from former passcodes
//   replacementAgreed   null, or { dataId, version }: the user agreed that the file on
//                       Drive with this content is replaced
//   storedState: as stored, or undefined

export function completeDriveSyncState(storedState) {
  return { fileId: null, version: null, lastSyncTimestamp: null, formerSalts: [], replacementAgreed: null, ...storedState }
}
