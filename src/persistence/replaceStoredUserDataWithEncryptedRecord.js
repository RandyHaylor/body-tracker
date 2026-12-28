// Loads a data file: its data takes the place of the user data stored on this device,
// and starts a session with its passcode. The record is opened first; a wrong
// passcode or a damaged file throws and changes nothing (see openEncryptedRecord).
// Neither does a failure to store it.
// The data gets a new ID, with the former ones on its list. So the user's other
// devices ask before they follow, and no sync brings the replaced data back.
// The device settings stay, Drive sync included: they belong to the person and the
// device. Only those that travel with the data come from the file. What they say
// about past exports was about the former data, so that starts over; the loaded data
// is in its file.
//   driveSyncState: fields to change (see completeDriveSyncState.js)
// Returns the user data.

import { ENCRYPTED_RECORD_FORMAT } from '../encryption/encryptedRecordFormat.js'
import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'
import { giveDataNewId } from './giveDataNewId.js'
import { openEncryptedRecord } from './openEncryptedRecord.js'
import { runUserDataStorageTaskExclusively } from './runUserDataStorageTaskExclusively.js'
import { storeUserDataWithPasscode } from './storeUserDataWithPasscode.js'
import { logStep } from '../logging/logStep.js'

const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export async function replaceStoredUserDataWithEncryptedRecord(encryptedRecord, passcode, { driveSyncState } = {}) {
  const loadedUserData = await openEncryptedRecord(encryptedRecord, passcode)
  logStep('The file is open: its data replaces the data on this device')
  return runUserDataStorageTaskExclusively(async function replaceStoredUserData() {
    const formerRecord = await getValueByKeyFromIndexedDbKeyValueStore(ENCRYPTED_DATA_KEY)
    // The IDs of another version's data may look different.
    const userData = giveDataNewId(loadedUserData, formerRecord?.format === ENCRYPTED_RECORD_FORMAT ? formerRecord : undefined)
    const currentTime = new Date().toISOString()
    await storeUserDataWithPasscode(userData, passcode, {
      salt: encryptedRecord.salt, driveSyncState, currentTime,
      changedDeviceSettings: { lastLocalFileExportTimestamp: currentTime, lastCsvExportTimestamp: null, lastGoogleDriveExportTimestamp: null }
    })
    return userData
  })
}
