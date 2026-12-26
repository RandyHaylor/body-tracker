// The data file (.btenc) to keep or move to another device: the stored data
// exactly as it is encrypted on this device, so it opens with the same
// passcode. Nothing is decrypted to make it. Same content as a Drive backup.
// Returns { fileName, mimeType, fileBytes }, or null when nothing is stored.

import { buildEncryptedUserDataBackupFileName } from '../googleDrive/buildEncryptedUserDataBackupFileName.js'
import { serializeEncryptedUserDataForGoogleDriveJsonBlob } from '../googleDrive/serializeEncryptedUserDataForGoogleDriveJsonBlob.js'
import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'

const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export async function createEncryptedUserDataFile() {
  const storedRecord = await getValueByKeyFromIndexedDbKeyValueStore(ENCRYPTED_DATA_KEY)
  if (!storedRecord) return null
  return {
    fileName: buildEncryptedUserDataBackupFileName(),
    mimeType: 'application/octet-stream',
    fileBytes: new TextEncoder().encode(JSON.stringify(serializeEncryptedUserDataForGoogleDriveJsonBlob(storedRecord)))
  }
}
