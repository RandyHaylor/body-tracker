// Encrypts a UserData object under the given passcode and stores the record in
// IndexedDB under 'user-data-encrypted'. The salt of the stored record is kept; the
// first save makes a new one. MUTATES `userData` in place: the persistence layer owns
// `lastChangedTimestamp`, and gives new data its ID (`dataId`, see createDataId.js) and an empty
// list of former IDs (`formerDataIds`). Data that is stored already keeps its ID.
// Data of another version of the app is never overwritten: then it throws, with the
// code 'OTHER_VERSION'.
// Mirrors v1's saveUserDataToIndexedDb, except v1 read the PIN from module-scoped
// session state; here it is passed explicitly to keep the function pure and testable.

import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'
import { changeValuesInOneTransaction } from '../indexedDbKeyValueStore/changeValuesInOneTransaction.js'
import { ENCRYPTED_RECORD_FORMAT } from '../encryption/encryptedRecordFormat.js'
import { EncryptedUserDataDecryptionError } from './encryptedUserDataDecryptionError.js'
import { createDataId } from './createDataId.js'
import { createSessionKeyKeeper } from './createSessionKeyKeeper.js'
import { encryptUserDataIntoRecord } from './encryptUserDataIntoRecord.js'
import { logStep } from '../logging/logStep.js'

const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export async function saveDecryptedUserDataToIndexedDbWithPasscode(userData, passcode) {
  logStep('Encrypting and storing the data', { 'topics': userData.userTopics?.length ?? 0, 'entries': userData.userEntries?.length ?? 0 })
  const keepKey = createSessionKeyKeeper()
  const formerRecord = await getValueByKeyFromIndexedDbKeyValueStore(ENCRYPTED_DATA_KEY)
  if (formerRecord && formerRecord.format !== ENCRYPTED_RECORD_FORMAT) {
    throw new EncryptedUserDataDecryptionError('OTHER_VERSION', 'The stored data was saved by another version of the app')
  }

  userData.lastChangedTimestamp = new Date().toISOString()
  userData.dataId ??= formerRecord?.dataId ?? createDataId()
  userData.formerDataIds ??= formerRecord?.formerDataIds ?? []

  let encryptionKey = null
  const encryptedRecord = await encryptUserDataIntoRecord(userData, passcode, {
    salt: formerRecord?.salt, onKeyFound(foundKey) { encryptionKey = foundKey }
  })
  await changeValuesInOneTransaction([{ key: ENCRYPTED_DATA_KEY, value: encryptedRecord }])
  keepKey({ passcode, salt: encryptedRecord.salt, encryptionKey })
  logStep('The data is stored on this device', { 'size in KB': Math.ceil(encryptedRecord.ciphertext.length / 1024) })
}
