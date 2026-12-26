// Encrypts a UserData object under the given passcode and persists the
// resulting blob to IndexedDB. Generates the per-user PBKDF2 salt on first
// save and reuses it on every subsequent save (v1 never rotates salts in
// the normal flow). MUTATES `userData.lastChangedTimestamp` in place — the
// persistence layer owns this field. Mirrors v1's saveUserDataToIndexedDb,
// except v1 read the PIN from module-scoped session state; here it is
// passed explicitly to keep the function pure and testable.
//
// Stored shape under 'user-data-encrypted':
//   { salt: ArrayBuffer, iv: ArrayBuffer, ciphertext: ArrayBuffer, version: number }

import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'
import { setValueByKeyInIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/setValueByKeyInIndexedDbKeyValueStore.js'
import { generateRandomEncryptionSalt } from '../encryption/generateRandomEncryptionSalt.js'
import { deriveAesGcmKeyFromUserPasscodeAndSalt } from '../encryption/deriveAesGcmKeyFromUserPasscodeAndSalt.js'
import { encryptUserDataPlaintextWithDerivedAesGcmKey } from '../encryption/encryptUserDataPlaintextWithDerivedAesGcmKey.js'

const USER_SALT_KEY = 'user-salt'
const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export async function saveDecryptedUserDataToIndexedDbWithPasscode(userData, passcode) {
  const existingSaltBuffer = await getValueByKeyFromIndexedDbKeyValueStore(USER_SALT_KEY)
  let salt
  if (!existingSaltBuffer) {
    salt = generateRandomEncryptionSalt()
    await setValueByKeyInIndexedDbKeyValueStore(USER_SALT_KEY, salt.buffer)
  } else {
    salt = new Uint8Array(existingSaltBuffer)
  }

  const derivedKey = await deriveAesGcmKeyFromUserPasscodeAndSalt(passcode, salt)

  // Persistence layer owns this timestamp.
  userData.lastChangedTimestamp = new Date().toISOString()

  const plaintextJson = JSON.stringify(userData)
  const encrypted = await encryptUserDataPlaintextWithDerivedAesGcmKey(plaintextJson, derivedKey)

  const storedRecord = {
    salt: salt.buffer,
    iv: encrypted.iv.buffer,
    ciphertext: encrypted.ciphertext.buffer,
    version: userData.schemaVersion
  }

  await setValueByKeyInIndexedDbKeyValueStore(ENCRYPTED_DATA_KEY, storedRecord)
}
