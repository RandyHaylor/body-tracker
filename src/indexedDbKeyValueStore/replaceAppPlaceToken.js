// Stores the token of the tab that is used from now on, unless another tab changed
// it meanwhile. Resolves to whether it did. The only write that needs no token.

import { APP_PLACE_TOKEN_KEY } from './appPlaceTokenKey.js'
import { openIndexedDbKeyValueStoreDatabase } from './openIndexedDbKeyValueStoreDatabase.js'
import { promisifyIndexedDbRequest } from './promisifyIndexedDbRequest.js'

export async function replaceAppPlaceToken(formerToken, token) {
  const databaseConnection = await openIndexedDbKeyValueStoreDatabase()
  const readWriteTransaction = databaseConnection.transaction('keyval', 'readwrite')
  const keyValueObjectStore = readWriteTransaction.objectStore('keyval')
  let isReplaced = false
  const tokenRequest = keyValueObjectStore.get(APP_PLACE_TOKEN_KEY)
  tokenRequest.onsuccess = () => {
    if (tokenRequest.result !== formerToken) return
    keyValueObjectStore.put(token, APP_PLACE_TOKEN_KEY)
    isReplaced = true
  }
  await promisifyIndexedDbRequest(readWriteTransaction)
  return isReplaced
}
