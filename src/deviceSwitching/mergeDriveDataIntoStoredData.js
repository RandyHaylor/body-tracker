// Merges opened data from Google Drive with the data on this device and stores it.
//   driveData   the opened data of the file
//   driveFile   see compareWithActiveDriveFile.js
//   options:
//     base            'device': IDs, salt and passcode of this device stay
//                     'drive': those of the file count from now on
//     drivePasscode   the passcode that opened the file
//     takesPasscode   with base 'device': the file has the new passcode of the same data
//     expectedRecord  the stored record that the decision was about
//     onDataStored    gets the stored data, awaited before any other save can start
// Returns false, with nothing changed, if this device has other data or another
// passcode by now.

import { mergeUserData } from '../merge/mergeUserData.js'
import { getEncryptedUserDataSessionPasscode } from '../persistence/getEncryptedUserDataSessionPasscode.js'
import { openEncryptedRecord } from '../persistence/openEncryptedRecord.js'
import { runUserDataStorageTaskExclusively } from '../persistence/runUserDataStorageTaskExclusively.js'
import { storeUserDataWithPasscode } from '../persistence/storeUserDataWithPasscode.js'
import { changeDriveSyncState } from '../persistence/changeDriveSyncState.js'
import { readDriveSyncState } from '../persistence/readDriveSyncState.js'
import { checkWhetherContentIsSame } from './checkWhetherContentIsSame.js'
import { combineUploadTimestamps } from './combineUploadTimestamps.js'
import { noteThatDriveHasRecord } from './noteThatDriveHasRecord.js'
import { readStoredRecord } from './readStoredRecord.js'

export async function mergeDriveDataIntoStoredData(driveData, driveFile, { base, drivePasscode, takesPasscode = false, expectedRecord, onDataStored = async () => {} }) {
  return runUserDataStorageTaskExclusively(async function mergeAndStore() {
    const storedRecord = await readStoredRecord()
    const sessionPasscode = getEncryptedUserDataSessionPasscode()
    if (!sessionPasscode || storedRecord?.dataId !== expectedRecord.dataId || storedRecord.salt !== expectedRecord.salt) return false

    const deviceData = await openEncryptedRecord(storedRecord, sessionPasscode)
    const { mergedData } = base === 'drive' ? mergeUserData(driveData, deviceData) : mergeUserData(deviceData, driveData)
    const usesDrivePasscode = base === 'drive' || takesPasscode
    // After a restore on this device, Drive still has the former data. It is merged in
    // now, so the file may be replaced.
    const isOtherIdOnDrive = base === 'device' && storedRecord.dataId !== driveFile.record.dataId
    const ownTimestamps = storedRecord.dataId === driveFile.record.dataId ? (await readDriveSyncState()).uploadTimestamps : []
    const seenOnDrive = isOtherIdOnDrive
      ? { fileId: driveFile.id, contentOnDrive: null, replacementAgreed: { contentMark: driveFile.contentMark, keepsCopy: true } }
      : {
          fileId: driveFile.id, contentOnDrive: { uploadTimestamp: driveFile.uploadTimestamp, contentMark: driveFile.contentMark },
          uploadTimestamps: combineUploadTimestamps(ownTimestamps, driveFile.uploadTimestamps), replacementAgreed: null
        }

    let presentRecord = storedRecord
    if (usesDrivePasscode || !checkWhetherContentIsSame(mergedData, deviceData)) {
      presentRecord = await storeUserDataWithPasscode(mergedData, usesDrivePasscode ? drivePasscode : sessionPasscode, {
        salt: usesDrivePasscode ? driveFile.record.salt : storedRecord.salt, driveSyncState: { ...seenOnDrive, recordOnDrive: null }
      })
      await onDataStored(mergedData)
    } else await changeDriveSyncState(seenOnDrive)

    const isSameOnDrive = presentRecord.dataId === driveFile.record.dataId && presentRecord.salt === driveFile.record.salt && checkWhetherContentIsSame(mergedData, driveData)
    if (isSameOnDrive) await noteThatDriveHasRecord(presentRecord, { exportTimestamp: mergedData.lastChangedTimestamp })
    return true
  })
}
