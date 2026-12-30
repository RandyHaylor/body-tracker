// Encrypts the list of upload timestamps that goes into a data file next to its record,
// with the key of the record and bound to it. Returns { iv, ciphertext } as base64 text.

import { convertBytesToBase64Text } from '../encryption/convertBytesToBase64Text.js'
import { encryptBytesWithAesGcmKey } from '../encryption/encryptBytesWithAesGcmKey.js'
import { findOrDeriveEncryptionKey } from '../persistence/findOrDeriveEncryptionKey.js'

export async function encryptUploadTimestamps(uploadTimestamps, encryptedRecord, passcode) {
  const encryptionKey = await findOrDeriveEncryptionKey(passcode, encryptedRecord.salt)
  const { iv, ciphertext } = await encryptBytesWithAesGcmKey(new TextEncoder().encode(JSON.stringify(uploadTimestamps)), encryptionKey, 'uploadTimestamps ' + encryptedRecord.iv)
  return { iv: convertBytesToBase64Text(iv), ciphertext: convertBytesToBase64Text(ciphertext) }
}
