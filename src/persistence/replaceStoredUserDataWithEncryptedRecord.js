// Loads a data file: replaces the user data stored on this device with the
// encrypted record from it, and starts a session with its passcode. The record
// is opened first; a wrong passcode or a damaged file throws and changes
// nothing (see decryptEncryptedUserDataRecordWithPasscode). Neither does a
// failure to store it. The device settings stay, Drive sync
// included: they belong to the person and the device. What they say about past
// exports was about the former data, so that starts over; the loaded data is in
// its file. Returns the user data.

import { createDefaultDeviceSpecificUserSettings } from './createDefaultDeviceSpecificUserSettings.js'
import { decryptEncryptedUserDataRecordWithPasscode } from './decryptEncryptedUserDataRecordWithPasscode.js'
import { getDeviceSpecificUserSettings } from './getDeviceSpecificUserSettings.js'
import { runUserDataStorageTaskExclusively } from './runUserDataStorageTaskExclusively.js'
import { saveImportedEncryptedUserDataToIndexedDb } from './saveImportedEncryptedUserDataToIndexedDb.js'
import { setEncryptedUserDataSessionPasscode } from './setEncryptedUserDataSessionPasscode.js'
import { logStep } from '../logging/logStep.js'

const STASH_KEY = 'toMerge'
const DEVICE_SPECIFIC_USER_SETTINGS_KEY = 'device-specific-user-settings'

export async function replaceStoredUserDataWithEncryptedRecord(encryptedRecord, passcode) {
  const loadedUserData = await decryptEncryptedUserDataRecordWithPasscode(encryptedRecord, passcode)
  logStep('The file is open: its data replaces the data on this device')
  await runUserDataStorageTaskExclusively(async function replaceStoredUserData() {
    const changedSettings = {
      ...(await getDeviceSpecificUserSettings() || createDefaultDeviceSpecificUserSettings()),
      lastLocalFileExportTimestamp: new Date().toISOString(),
      lastCsvExportTimestamp: null,
      lastGoogleDriveExportTimestamp: null
    }
    await saveImportedEncryptedUserDataToIndexedDb(encryptedRecord, [
      { key: STASH_KEY, isDeleted: true },
      { key: DEVICE_SPECIFIC_USER_SETTINGS_KEY, value: changedSettings }
    ])
  })
  setEncryptedUserDataSessionPasscode(passcode)
  return loadedUserData
}
