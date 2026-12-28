// Reads the encrypted record from IndexedDB and opens it with the passcode.
// Returns the user data, or null when nothing is stored (first-time user). Throws
// what openEncryptedRecord throws. Mirrors v1's loadUserDataFromIndexedDb, except
// v1 read the PIN from module-scoped session state; here it is passed explicitly.

import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'
import { createSessionKeyKeeper } from './createSessionKeyKeeper.js'
import { openEncryptedRecord } from './openEncryptedRecord.js'

const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export async function loadDecryptedUserDataFromIndexedDbWithPasscode(passcode) {
  const keepKey = createSessionKeyKeeper()
  const storedRecord = await getValueByKeyFromIndexedDbKeyValueStore(ENCRYPTED_DATA_KEY)
  if (!storedRecord) {
    return null
  }

  return openEncryptedRecord(storedRecord, passcode, {
    onKeyProven: (encryptionKey) => keepKey({ passcode, salt: storedRecord.salt, encryptionKey })
  })
}
