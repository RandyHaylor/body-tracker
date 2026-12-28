// Opens an encrypted record (see encryptedRecordFormat.js) and returns the user data
// in it. Throws an EncryptedUserDataDecryptionError:
//   'OTHER_VERSION'  saved by another version of the app; the passcode is not tried
//   'CORRUPTED_DATA' parts are missing, or what comes out can not be read
//   'WRONG_PIN'      the passcode does not open it, or it was changed
// If the key can't be calculated, the error is that of
// deriveAesGcmKeyFromUserPasscodeAndSalt.js, with the code 'KEY_NOT_CALCULATED'.
//   onKeyProven(encryptionKey): gets the key that has opened it

import { convertBase64TextToBytes } from '../encryption/convertBase64TextToBytes.js'
import { decompressBytesToText } from '../encryption/decompressBytesToText.js'
import { decryptBytesWithAesGcmKey } from '../encryption/decryptBytesWithAesGcmKey.js'
import { ENCRYPTED_RECORD_FORMAT } from '../encryption/encryptedRecordFormat.js'
import { readEncryptedRecord } from '../encryption/readEncryptedRecord.js'
import { writeProtectedPartOfRecord } from '../encryption/writeProtectedPartOfRecord.js'
import { EncryptedUserDataDecryptionError } from './encryptedUserDataDecryptionError.js'
import { findOrDeriveEncryptionKey } from './findOrDeriveEncryptionKey.js'

export async function openEncryptedRecord(encryptedRecord, passcode, { onKeyProven = () => {} } = {}) {
  if (encryptedRecord.format !== ENCRYPTED_RECORD_FORMAT) throw new EncryptedUserDataDecryptionError('OTHER_VERSION', 'Saved by another version of the app')
  const record = readEncryptedRecord(encryptedRecord)
  if (!record) throw new EncryptedUserDataDecryptionError('CORRUPTED_DATA', 'Parts of the encrypted record are missing')

  const encryptionKey = await findOrDeriveEncryptionKey(passcode, record.salt)
  const encryptedPart = { iv: convertBase64TextToBytes(record.iv), ciphertext: convertBase64TextToBytes(record.ciphertext) }
  let compressedBytes
  try {
    compressedBytes = await decryptBytesWithAesGcmKey(encryptedPart, encryptionKey, writeProtectedPartOfRecord(record))
  } catch (decryptError) {
    throw new EncryptedUserDataDecryptionError('WRONG_PIN', 'Failed to decrypt data - incorrect passcode')
  }
  onKeyProven(encryptionKey)
  try {
    return JSON.parse(await decompressBytesToText(compressedBytes))
  } catch (readError) {
    throw new EncryptedUserDataDecryptionError('CORRUPTED_DATA', 'Failed to read the decrypted data')
  }
}
