// The list of upload timestamps of a data file, see encryptUploadTimestamps.js. Empty if
// there is none or it can't be read: then the data is merged, which is always right.

import { convertBase64TextToBytes } from '../encryption/convertBase64TextToBytes.js'
import { decryptBytesWithAesGcmKey } from '../encryption/decryptBytesWithAesGcmKey.js'
import { findOrDeriveEncryptionKey } from '../persistence/findOrDeriveEncryptionKey.js'

export async function decryptUploadTimestamps(encryptedTimestamps, encryptedRecord, passcode) {
  try {
    const encryptionKey = await findOrDeriveEncryptionKey(passcode, encryptedRecord.salt)
    const encryptedPart = { iv: convertBase64TextToBytes(encryptedTimestamps.iv), ciphertext: convertBase64TextToBytes(encryptedTimestamps.ciphertext) }
    const listText = new TextDecoder().decode(await decryptBytesWithAesGcmKey(encryptedPart, encryptionKey, 'uploadTimestamps ' + encryptedRecord.iv))
    return JSON.parse(listText).filter(Number.isSafeInteger)
  } catch (readError) {
    return []
  }
}
