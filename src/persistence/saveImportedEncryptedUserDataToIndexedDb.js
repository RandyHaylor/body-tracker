// Stores an already-encrypted record (from Google Drive or a data file, read by
// parseDataFileText) in IndexedDB as it is. Its salt comes with it, and therefore
// its PIN becomes the device PIN. Mirrors v1's saveEncryptedDataToIndexedDb.
//   changesWithIt: more changes that belong to the same transaction (see
//                  changeValuesInOneTransaction)

import { changeValuesInOneTransaction } from '../indexedDbKeyValueStore/changeValuesInOneTransaction.js'
import { logStep } from '../logging/logStep.js'

const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export async function saveImportedEncryptedUserDataToIndexedDb(encryptedRecord, changesWithIt = []) {
  await changeValuesInOneTransaction([{ key: ENCRYPTED_DATA_KEY, value: encryptedRecord }, ...changesWithIt])
  logStep('The data of the file is stored on this device', { 'size in KB': Math.ceil(encryptedRecord.ciphertext.length / 1024) })
}
