// What is stored on this device, found out without a passcode:
//   'none'          nothing
//   'thisVersion'   data that this version of the app can open
//   'otherVersion'  data saved by another version of the app

import { ENCRYPTED_RECORD_FORMAT } from '../encryption/encryptedRecordFormat.js'
import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'

const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export async function recognizeStoredUserData() {
  const storedRecord = await getValueByKeyFromIndexedDbKeyValueStore(ENCRYPTED_DATA_KEY)
  if (storedRecord === undefined) return 'none'
  return storedRecord?.format === ENCRYPTED_RECORD_FORMAT ? 'thisVersion' : 'otherVersion'
}
