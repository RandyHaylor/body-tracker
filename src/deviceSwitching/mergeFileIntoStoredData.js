// Merges the opened data of a file into the data on this device, which keeps its IDs and
// its passcode. The next sync saves it on Google Drive.
//   onDataStored: gets the stored data, awaited before any other save can start
// Returns false, with nothing changed, if nobody is logged in any more.

import { mergeUserData } from '../merge/mergeUserData.js'
import { getEncryptedUserDataSessionPasscode } from '../persistence/getEncryptedUserDataSessionPasscode.js'
import { openEncryptedRecord } from '../persistence/openEncryptedRecord.js'
import { runUserDataStorageTaskExclusively } from '../persistence/runUserDataStorageTaskExclusively.js'
import { storeUserDataWithPasscode } from '../persistence/storeUserDataWithPasscode.js'
import { checkWhetherContentIsSame } from './checkWhetherContentIsSame.js'
import { readStoredRecord } from './readStoredRecord.js'

export function mergeFileIntoStoredData(fileData, onDataStored = async () => {}) {
  return runUserDataStorageTaskExclusively(async function mergeAndStore() {
    const storedRecord = await readStoredRecord()
    const passcode = getEncryptedUserDataSessionPasscode()
    if (!storedRecord || !passcode) return false
    const deviceData = await openEncryptedRecord(storedRecord, passcode)
    const { mergedData } = mergeUserData(deviceData, fileData)
    if (checkWhetherContentIsSame(mergedData, deviceData)) return true
    await storeUserDataWithPasscode(mergedData, passcode, { salt: storedRecord.salt })
    await onDataStored(mergedData)
    return true
  })
}
