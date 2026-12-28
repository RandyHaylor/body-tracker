// Encrypts user data with a passcode into a record (see encryptedRecordFormat.js).
// The ID of the data and its former IDs are copied from the user data into the
// readable part.
//   salt: that of the record it replaces, so that the same passcode gives the same
//         key; a new random one if there is none
//   onKeyFound(encryptionKey): gets the key that was used

import { compressTextToBytes } from '../encryption/compressTextToBytes.js'
import { convertBytesToBase64Text } from '../encryption/convertBytesToBase64Text.js'
import { encryptBytesWithAesGcmKey } from '../encryption/encryptBytesWithAesGcmKey.js'
import { ENCRYPTED_RECORD_FORMAT } from '../encryption/encryptedRecordFormat.js'
import { generateRandomEncryptionSalt } from '../encryption/generateRandomEncryptionSalt.js'
import { KEY_DERIVATION_PARAMETERS } from '../encryption/keyDerivationParameters.js'
import { writeProtectedPartOfRecord } from '../encryption/writeProtectedPartOfRecord.js'
import { findOrDeriveEncryptionKey } from './findOrDeriveEncryptionKey.js'

export async function encryptUserDataIntoRecord(userData, passcode, { salt = convertBytesToBase64Text(generateRandomEncryptionSalt()), onKeyFound = () => {} } = {}) {
  const readableFields = {
    format: ENCRYPTED_RECORD_FORMAT, dataId: userData.dataId, formerDataIds: userData.formerDataIds,
    keyDerivation: { ...KEY_DERIVATION_PARAMETERS }, salt
  }
  const encryptionKey = await findOrDeriveEncryptionKey(passcode, salt)
  const { iv, ciphertext } = await encryptBytesWithAesGcmKey(
    await compressTextToBytes(JSON.stringify(userData)), encryptionKey, writeProtectedPartOfRecord(readableFields)
  )
  onKeyFound(encryptionKey)
  return { ...readableFields, iv: convertBytesToBase64Text(iv), ciphertext: convertBytesToBase64Text(ciphertext) }
}
