// Stores and deletes values, all of them or none. Every write of the app comes
// through here. It rejects, with nothing changed, if another tab is in use
// (see src/oneTab/appPlaceState.js).
//   changes: [{ key, value }, { key, isDeleted: true }, or { key, buildValue }]
//     buildValue(formerValue) gives the new value from the one stored now, so that
//     two changes of the same value at the same time both count

import { appPlaceState } from '../oneTab/appPlaceState.js'
import { APP_PLACE_TOKEN_KEY } from './appPlaceTokenKey.js'
import { openIndexedDbKeyValueStoreDatabase } from './openIndexedDbKeyValueStoreDatabase.js'
import { promisifyIndexedDbRequest } from './promisifyIndexedDbRequest.js'
import { logProblem } from '../logging/logProblem.js'
import { logStep } from '../logging/logStep.js'

const USER_DATA_KEY = 'user-data-encrypted'

export async function changeValuesInOneTransaction(changes) {
  const databaseConnection = await openIndexedDbKeyValueStoreDatabase()
  const readWriteTransaction = databaseConnection.transaction('keyval', 'readwrite')
  const keyValueObjectStore = readWriteTransaction.objectStore('keyval')
  let isRefused = false
  let changeError = null
  const tokenRequest = keyValueObjectStore.get(APP_PLACE_TOKEN_KEY)
  tokenRequest.onsuccess = () => {
    isRefused = tokenRequest.result !== appPlaceState.token
    try {
      if (isRefused) throw new Error('Not stored: the app is used in another tab')
      for (const { key, value, isDeleted, buildValue } of changes) {
        if (isDeleted) keyValueObjectStore.delete(key)
        else if (buildValue) buildValueFromStoredOne(key, buildValue)
        else keyValueObjectStore.put(value, key)
      }
    } catch (thrownError) {
      stopWith(thrownError)
    }
  }
  function buildValueFromStoredOne(key, buildValue) {
    const formerValueRequest = keyValueObjectStore.get(key)
    formerValueRequest.onsuccess = () => {
      try {
        keyValueObjectStore.put(buildValue(formerValueRequest.result), key)
      } catch (thrownError) {
        stopWith(thrownError)
      }
    }
  }
  function stopWith(thrownError) {
    changeError = thrownError
    readWriteTransaction.abort()
  }
  try {
    await promisifyIndexedDbRequest(readWriteTransaction)
  } catch (transactionError) {
    if (isRefused) {
      logStep('Not stored: the app is used in another tab')
      if (changes.some((oneChange) => oneChange.key === USER_DATA_KEY)) appPlaceState.changeWasRefused = true
      appPlaceState.onPlaceLost?.()
    } else logProblem('The browser could not store it', changeError || transactionError)
    throw changeError || transactionError
  }
}
