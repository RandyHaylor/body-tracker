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
import { changeValuesInOneTransaction } from '../indexedDbKeyValueStore/changeValuesInOneTransaction.js'
import { generateRandomEncryptionSalt } from '../encryption/generateRandomEncryptionSalt.js'
import { deriveAesGcmKeyFromUserPasscodeAndSalt } from '../encryption/deriveAesGcmKeyFromUserPasscodeAndSalt.js'
import { encryptUserDataPlaintextWithDerivedAesGcmKey } from '../encryption/encryptUserDataPlaintextWithDerivedAesGcmKey.js'
import { logStep } from '../logging/logStep.js'

const USER_SALT_KEY = 'user-salt'
const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export async function saveDecryptedUserDataToIndexedDbWithPasscode(userData, passcode) {
  logStep('Encrypting and storing the data', { 'topics': userData.userTopics?.length ?? 0, 'entries': userData.userEntries?.length ?? 0 })
  const existingSaltBuffer = await getValueByKeyFromIndexedDbKeyValueStore(USER_SALT_KEY)
  const salt = existingSaltBuffer ? new Uint8Array(existingSaltBuffer) : generateRandomEncryptionSalt()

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

  await changeValuesInOneTransaction([
    ...(existingSaltBuffer ? [] : [{ key: USER_SALT_KEY, value: salt.buffer }]),
    { key: ENCRYPTED_DATA_KEY, value: storedRecord }
  ])
  logStep('The data is stored on this device', { 'size in KB': Math.ceil(encrypted.ciphertext.byteLength / 1024) })
}
