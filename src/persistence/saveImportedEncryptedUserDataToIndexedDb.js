// Stores an already-encrypted user-data record (e.g. one fetched from
// Google Drive or a local .btenc file) directly into IndexedDB. Accepts
// the JSON-friendly arrays-of-numbers shape used at the file-IO boundary
// and reconstitutes ArrayBuffers. Overwrites both 'user-salt' AND
// 'user-data-encrypted' — the imported file's salt becomes the device
// salt, and therefore the imported file's PIN becomes the device PIN.
// Mirrors v1's saveEncryptedDataToIndexedDb. Two sequential `set` calls;
// no transaction (parity with v1).
//
// Input shape:
//   { salt: number[], iv: number[], ciphertext: number[], version: number }

import { setValueByKeyInIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/setValueByKeyInIndexedDbKeyValueStore.js'

const USER_SALT_KEY = 'user-salt'
const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export async function saveImportedEncryptedUserDataToIndexedDb(encryptedData) {
  const saltBuffer = new Uint8Array(encryptedData.salt).buffer
  const storedRecord = {
    salt: saltBuffer,
    iv: new Uint8Array(encryptedData.iv).buffer,
    ciphertext: new Uint8Array(encryptedData.ciphertext).buffer,
    version: encryptedData.version
  }

  await setValueByKeyInIndexedDbKeyValueStore(USER_SALT_KEY, saltBuffer)
  await setValueByKeyInIndexedDbKeyValueStore(ENCRYPTED_DATA_KEY, storedRecord)
}
