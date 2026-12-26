// Opens one encrypted user data record ({ salt, iv, ciphertext }, as buffers or
// number arrays) and returns the user data in it. Throws an
// EncryptedUserDataDecryptionError: 'WRONG_PIN' when the passcode does not open
// it (or it was changed), 'CORRUPTED_DATA' when what comes out is not JSON.

import { decryptUserDataCiphertextWithDerivedAesGcmKey } from '../encryption/decryptUserDataCiphertextWithDerivedAesGcmKey.js'
import { deriveAesGcmKeyFromUserPasscodeAndSalt } from '../encryption/deriveAesGcmKeyFromUserPasscodeAndSalt.js'
import { EncryptedUserDataDecryptionError } from './encryptedUserDataDecryptionError.js'

export async function decryptEncryptedUserDataRecordWithPasscode({ salt, iv, ciphertext }, passcode) {
  const derivedKey = await deriveAesGcmKeyFromUserPasscodeAndSalt(passcode, new Uint8Array(salt))
  let plaintext
  try {
    plaintext = await decryptUserDataCiphertextWithDerivedAesGcmKey(
      { iv: new Uint8Array(iv), ciphertext: new Uint8Array(ciphertext) }, derivedKey
    )
  } catch (decryptError) {
    if (decryptError instanceof EncryptedUserDataDecryptionError) throw decryptError
    throw new EncryptedUserDataDecryptionError('WRONG_PIN', 'Failed to decrypt data - incorrect passcode')
  }
  try {
    return JSON.parse(plaintext)
  } catch (parseError) {
    throw new EncryptedUserDataDecryptionError('CORRUPTED_DATA', 'Failed to parse decrypted data as JSON')
  }
}
