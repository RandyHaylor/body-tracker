// Stores an already-encrypted user-data record (e.g. one fetched from
// Google Drive or a local .btenc file) directly into IndexedDB. Accepts
// the JSON-friendly arrays-of-numbers shape used at the file-IO boundary
// and reconstitutes ArrayBuffers. Overwrites both 'user-salt' AND
// 'user-data-encrypted' — the imported file's salt becomes the device
// salt, and therefore the imported file's PIN becomes the device PIN.
// Mirrors v1's saveEncryptedDataToIndexedDb, but stores both or neither.
//   changesWithIt: more changes that belong to the same transaction (see
//                  changeValuesInOneTransaction)
//
// Input shape:
//   { salt: number[], iv: number[], ciphertext: number[], version: number }

import { changeValuesInOneTransaction } from '../indexedDbKeyValueStore/changeValuesInOneTransaction.js'
import { logStep } from '../logging/logStep.js'

const USER_SALT_KEY = 'user-salt'
const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export async function saveImportedEncryptedUserDataToIndexedDb(encryptedData, changesWithIt = []) {
  const saltBuffer = new Uint8Array(encryptedData.salt).buffer
  const storedRecord = {
    salt: saltBuffer,
    iv: new Uint8Array(encryptedData.iv).buffer,
    ciphertext: new Uint8Array(encryptedData.ciphertext).buffer,
    version: encryptedData.version
  }

  await changeValuesInOneTransaction([
    { key: USER_SALT_KEY, value: saltBuffer },
    { key: ENCRYPTED_DATA_KEY, value: storedRecord },
    ...changesWithIt
  ])
  logStep('The data of the file is stored on this device', { 'size in KB': Math.ceil(storedRecord.ciphertext.byteLength / 1024) })
}
