// Returns true iff encrypted user data is present in IndexedDB under the
// 'user-data-encrypted' key. Used at app boot to choose between the
// "create passcode" UX (no data yet) and the "enter passcode" UX
// (returning user). Mirrors v1's hasLocalUserData.

import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'

const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export async function checkWhetherLocalEncryptedUserDataExists() {
  const stored = await getValueByKeyFromIndexedDbKeyValueStore(ENCRYPTED_DATA_KEY)
  return stored !== undefined
}
