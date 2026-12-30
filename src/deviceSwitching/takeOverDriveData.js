// The data on Google Drive takes the place of the data on this device, with its IDs
// and its passcode. The user has agreed, or this device has no changes of its own.
//   comparison: see compareWithActiveDriveFile.js, with driveData
//   drivePasscode: opened driveData
//   options.onlyIfUnchanged: not if something was changed here since the comparison
// Returns false, with nothing changed, if the data on this device was replaced
// meanwhile, or changed with that option.

import { runUserDataStorageTaskExclusively } from '../persistence/runUserDataStorageTaskExclusively.js'
import { storeUserDataWithPasscode } from '../persistence/storeUserDataWithPasscode.js'
import { noteThatDriveHasRecord } from './noteThatDriveHasRecord.js'
import { readStoredRecord } from './readStoredRecord.js'

export function takeOverDriveData({ driveFile, driveData, storedRecord }, drivePasscode, onDataStored = async () => {}, { onlyIfUnchanged = false } = {}) {
  return runUserDataStorageTaskExclusively(async function replaceStoredData() {
    const latestRecord = await readStoredRecord()
    if (latestRecord?.dataId !== storedRecord.dataId || (onlyIfUnchanged && latestRecord.iv !== storedRecord.iv)) return false
    const presentRecord = await storeUserDataWithPasscode(driveData, drivePasscode, {
      salt: driveFile.record.salt,
      driveSyncState: {
        fileId: driveFile.id, contentOnDrive: { uploadTimestamp: driveFile.uploadTimestamp, contentMark: driveFile.contentMark },
        uploadTimestamps: driveFile.uploadTimestamps, replacementAgreed: null
      }
    })
    await onDataStored(driveData)
    await noteThatDriveHasRecord(presentRecord, { exportTimestamp: driveData.lastChangedTimestamp })
    return true
  })
}
