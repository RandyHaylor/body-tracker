// Reads the encrypted blob from IndexedDB and decrypts it under the given
// passcode, returning the parsed UserData object. Returns null when no
// encrypted data is stored (first-time user). Throws an
// EncryptedUserDataDecryptionError with code 'CORRUPTED_DATA' when the salt
// is missing while ciphertext is present, or when the decrypted bytes are
// not valid JSON. Any other decryption failure (auth-tag mismatch from the
// wrong PIN, tampered ciphertext, etc.) is reclassified as code
// 'WRONG_PIN'. Mirrors v1's loadUserDataFromIndexedDb, except v1 read the
// PIN from module-scoped session state; here it is passed explicitly.

import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'
import { decryptEncryptedUserDataRecordWithPasscode } from './decryptEncryptedUserDataRecordWithPasscode.js'
import { EncryptedUserDataDecryptionError } from './encryptedUserDataDecryptionError.js'

const USER_SALT_KEY = 'user-salt'
const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export async function loadDecryptedUserDataFromIndexedDbWithPasscode(passcode) {
  const storedRecord = await getValueByKeyFromIndexedDbKeyValueStore(ENCRYPTED_DATA_KEY)
  if (!storedRecord) {
    return null
  }

  const saltBuffer = await getValueByKeyFromIndexedDbKeyValueStore(USER_SALT_KEY)
  if (!saltBuffer) {
    throw new EncryptedUserDataDecryptionError(
      'CORRUPTED_DATA',
      'Salt not found but encrypted data exists'
    )
  }

  return decryptEncryptedUserDataRecordWithPasscode({ ...storedRecord, salt: saltBuffer }, passcode)
}
