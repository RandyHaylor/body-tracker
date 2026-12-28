// The data on Google Drive takes the place of the data on this device, with its IDs
// and its passcode. The user has agreed.
//   comparison: see compareWithActiveDriveFile.js, with driveData
//   drivePasscode: opened driveData
// Returns false, with nothing changed, if the data on this device was replaced
// meanwhile.

import { runUserDataStorageTaskExclusively } from '../persistence/runUserDataStorageTaskExclusively.js'
import { storeUserDataWithPasscode } from '../persistence/storeUserDataWithPasscode.js'
import { noteThatDriveHasRecord } from './noteThatDriveHasRecord.js'
import { readStoredRecord } from './readStoredRecord.js'

export function takeOverDriveData({ driveFile, driveData, storedRecord }, drivePasscode, onDataStored = async () => {}) {
  return runUserDataStorageTaskExclusively(async function replaceStoredData() {
    if ((await readStoredRecord())?.dataId !== storedRecord.dataId) return false
    const presentRecord = await storeUserDataWithPasscode(driveData, drivePasscode, {
      salt: driveFile.record.salt,
      driveSyncState: { fileId: driveFile.id, version: driveFile.version, dataIdOnDrive: driveFile.record.dataId, replacementAgreed: null }
    })
    await onDataStored(driveData)
    await noteThatDriveHasRecord(presentRecord, { exportTimestamp: driveData.lastChangedTimestamp })
    return true
  })
}
