// Loads a data file: replaces the user data stored on this device with the
// encrypted record from it, and starts a session with its passcode. The record
// is opened first; a wrong passcode or a damaged file throws and changes
// nothing (see decryptEncryptedUserDataRecordWithPasscode). If storing fails,
// the former data is put back. The device settings stay, Drive sync
// included: they belong to the person and the device. What they say about past
// exports was about the former data, so that starts over; the loaded data is in
// its file. Returns the user data.

import { deleteValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/deleteValueByKeyFromIndexedDbKeyValueStore.js'
import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'
import { setValueByKeyInIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/setValueByKeyInIndexedDbKeyValueStore.js'
import { clearStashedIncomingEncryptedUserDataBlob } from './clearStashedIncomingEncryptedUserDataBlob.js'
import { createDefaultDeviceSpecificUserSettings } from './createDefaultDeviceSpecificUserSettings.js'
import { decryptEncryptedUserDataRecordWithPasscode } from './decryptEncryptedUserDataRecordWithPasscode.js'
import { getDeviceSpecificUserSettings } from './getDeviceSpecificUserSettings.js'
import { runUserDataStorageTaskExclusively } from './runUserDataStorageTaskExclusively.js'
import { saveDeviceSpecificUserSettings } from './saveDeviceSpecificUserSettings.js'
import { saveImportedEncryptedUserDataToIndexedDb } from './saveImportedEncryptedUserDataToIndexedDb.js'
import { setEncryptedUserDataSessionPasscode } from './setEncryptedUserDataSessionPasscode.js'

const STORED_KEYS = ['user-salt', 'user-data-encrypted']

export async function replaceStoredUserDataWithEncryptedRecord(encryptedRecord, passcode) {
  const loadedUserData = await decryptEncryptedUserDataRecordWithPasscode(encryptedRecord, passcode)
  await runUserDataStorageTaskExclusively(async function replaceStoredUserData() {
    const formerValues = await Promise.all(STORED_KEYS.map(getValueByKeyFromIndexedDbKeyValueStore))
    try {
      await saveImportedEncryptedUserDataToIndexedDb(encryptedRecord)
    } catch (storageError) {
      for (const [keyIndex, oneKey] of STORED_KEYS.entries()) {
        if (formerValues[keyIndex] === undefined) await deleteValueByKeyFromIndexedDbKeyValueStore(oneKey)
        else await setValueByKeyInIndexedDbKeyValueStore(oneKey, formerValues[keyIndex])
      }
      throw storageError
    }
    await clearStashedIncomingEncryptedUserDataBlob()
    await saveDeviceSpecificUserSettings({
      ...(await getDeviceSpecificUserSettings() || createDefaultDeviceSpecificUserSettings()),
      lastLocalFileExportTimestamp: new Date().toISOString(),
      lastCsvExportTimestamp: null,
      lastGoogleDriveExportTimestamp: null
    })
  })
  setEncryptedUserDataSessionPasscode(passcode)
  return loadedUserData
}
