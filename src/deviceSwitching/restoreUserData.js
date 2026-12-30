// Goes back to the data of a backup, which gets a new ID, so that the user's other
// devices ask before they follow. What it replaces is kept on Google Drive first; if
// that does not work, nothing is restored.
//   restoredData  the opened data of the backup
//   options:
//     newPasscode   if the user chose one. Otherwise the present one stays
//     onDataStored  gets the stored data, awaited before any other save can start
// Returns whether it is restored. The next sync replaces the active file. Throws a
// GoogleDriveProblem.

import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'
import { getEncryptedUserDataSessionPasscode } from '../persistence/getEncryptedUserDataSessionPasscode.js'
import { giveDataNewId } from '../persistence/giveDataNewId.js'
import { readDriveSyncState } from '../persistence/readDriveSyncState.js'
import { runUserDataStorageTaskExclusively } from '../persistence/runUserDataStorageTaskExclusively.js'
import { storeUserDataWithPasscode } from '../persistence/storeUserDataWithPasscode.js'
import { keepStoredRecordOnDrive } from './keepStoredRecordOnDrive.js'
import { readStoredRecord } from './readStoredRecord.js'
import { syncWithActiveDriveFile } from './syncWithActiveDriveFile.js'

export async function restoreUserData(restoredData, { newPasscode, onDataStored = async () => {} } = {}) {
  const syncResult = await syncWithActiveDriveFile({ onDataStored })
  const isUpToDate = syncResult.status === 'ok' || syncResult.comparison?.situation === 'fileToMerge'
  return runUserDataStorageTaskExclusively(async function storeRestoredData() {
    const storedRecord = await readStoredRecord()
    const sessionPasscode = getEncryptedUserDataSessionPasscode()
    if (!storedRecord || !sessionPasscode) return false
    const syncState = await readDriveSyncState()
    // In step with Drive, the active file is what gets replaced, and the sync keeps a
    // copy of it. Otherwise this device has something of its own.
    const isInStep = isUpToDate && syncState.recordOnDrive === storedRecord.iv
    if (!isInStep) await keepStoredRecordOnDrive((await getDeviceSpecificUserSettings()).googleDriveAutoSyncAccessToken, storedRecord)
    const presentData = giveDataNewId(restoredData, storedRecord)
    await storeUserDataWithPasscode(presentData, newPasscode ?? sessionPasscode, {
      salt: newPasscode === undefined ? storedRecord.salt : undefined,
      driveSyncState: {
        recordOnDrive: null,
        replacementAgreed: isUpToDate ? { contentMark: syncState.contentOnDrive.contentMark, keepsCopy: true } : null
      }
    })
    await onDataStored(presentData)
    return true
  })
}
