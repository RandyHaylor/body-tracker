// Derives a non-extractable AES-GCM-256 CryptoKey from the user's passcode and the
// salt of their data, with Argon2id and the values in keyDerivationParameters.js.
// The key can only be used in subtle.encrypt/decrypt calls, never be exported.
//
// Every passcode comes through here on its way to a key, so this is the place where
// letters with accents get their one form.
//
// If the browser can't calculate it, this throws with the code 'KEY_NOT_CALCULATED'.
// That says nothing about the passcode and must never count as a wrong try.

import { convertPasscodeToOneForm } from '../security/convertPasscodeToOneForm.js'
import { askArgon2idWorker } from './askArgon2idWorker.js'

export async function deriveAesGcmKeyFromUserPasscodeAndSalt(passcode, salt) {
  let keyBytes
  try {
    ({ keyBytes } = await askArgon2idWorker({ password: new TextEncoder().encode(convertPasscodeToOneForm(passcode)), salt }))
  } catch (calculationError) {
    throw Object.assign(new Error('The key could not be calculated'), { code: 'KEY_NOT_CALCULATED' })
  }
  const encryptionKey = await globalThis.crypto.subtle.importKey('raw', keyBytes, 'AES-GCM', false, ['encrypt', 'decrypt'])
  keyBytes.fill(0)
  return encryptionKey
}
