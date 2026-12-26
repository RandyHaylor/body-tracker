// Deletes everything about the user from this device's storage: the encrypted
// data, its salt, a stashed incoming backup, and the device settings. The
// settings hold the Google token and the sync flag; if they survived, the next
// profile made on this device would upload to the previous user's Drive.
// Mirrors v1, where every wipe deleted the user data and the device settings.
// The in-memory session is ended separately (src/app/endUserSession.js).
// Exclusive, so a save already running finishes first and is wiped too.

import { deleteValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/deleteValueByKeyFromIndexedDbKeyValueStore.js'
import { clearStashedIncomingEncryptedUserDataBlob } from './clearStashedIncomingEncryptedUserDataBlob.js'
import { deleteDeviceSpecificUserSettings } from './deleteDeviceSpecificUserSettings.js'
import { runUserDataStorageTaskExclusively } from './runUserDataStorageTaskExclusively.js'

const USER_SALT_KEY = 'user-salt'
const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export function wipeAllLocallyStoredUserData() {
  return runUserDataStorageTaskExclusively(async function deleteAllStoredUserData() {
    await deleteValueByKeyFromIndexedDbKeyValueStore(ENCRYPTED_DATA_KEY)
    await deleteValueByKeyFromIndexedDbKeyValueStore(USER_SALT_KEY)
    await clearStashedIncomingEncryptedUserDataBlob()
    await deleteDeviceSpecificUserSettings()
  })
}
