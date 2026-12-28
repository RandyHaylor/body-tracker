// The encrypted record of the data on this device, or undefined.

import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'

export function readStoredRecord() {
  return getValueByKeyFromIndexedDbKeyValueStore('user-data-encrypted')
}
