// Makes this tab the one in use, for as long as it is open. Resolves to whether it
// worked. After that only this tab can write (see appPlaceState.js).
//   takesPlace:     also if another tab has the place. That tab is told, even one
//                   that is asleep, as soon as it wakes up. Else it only waits a
//                   moment, because a page that is reloaded may still have it
//   onPlaceLost():  another tab took the place

import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'
import { APP_PLACE_TOKEN_KEY } from '../indexedDbKeyValueStore/appPlaceTokenKey.js'
import { replaceAppPlaceToken } from '../indexedDbKeyValueStore/replaceAppPlaceToken.js'
import { appPlaceState } from './appPlaceState.js'
import { buildSavingLockName } from './buildSavingLockName.js'
import { requestLockWithinTime } from './requestLockWithinTime.js'

const PLACE_LOCK_NAME = 'body-tracker place'

export async function claimAppPlace({ takesPlace = false, onPlaceLost, waitMilliseconds = 1000, waitForSavesMilliseconds = 10000 }) {
  let placeIsLost = false
  appPlaceState.onPlaceLost = onPlaceLost

  const hasPlace = await new Promise((resolve, reject) => {
    let isHeld = false
    // Held until the page is gone.
    const holdPlace = () => {
      isHeld = true
      resolve(true)
      return new Promise(() => {})
    }
    const placeRequest = takesPlace
      ? navigator.locks.request(PLACE_LOCK_NAME, { steal: true }, holdPlace)
      : requestLockWithinTime(PLACE_LOCK_NAME, waitMilliseconds, holdPlace)
    placeRequest.then(() => resolve(false), (lockError) => {
      if (!isHeld) {
        reject(lockError)
        return
      }
      placeIsLost = true
      onPlaceLost()
    })
  })
  if (!hasPlace) return false

  // Saves that the former tab has begun are finished first. One that is stuck
  // because its tab is asleep is not waited for; its writes are refused later.
  const token = crypto.randomUUID()
  for (;;) {
    const formerToken = await getValueByKeyFromIndexedDbKeyValueStore(APP_PLACE_TOKEN_KEY)
    const storeToken = () => (placeIsLost ? false : replaceAppPlaceToken(formerToken, token))
    const { isGranted, taskResult } = await requestLockWithinTime(buildSavingLockName(formerToken), waitForSavesMilliseconds, storeToken)
    if (isGranted ? taskResult : await storeToken()) break
    // Another tab was faster. By the time of this answer, the browser has also
    // said whether that one took the place from here.
    await navigator.locks.query()
    if (placeIsLost) return false
  }
  if (placeIsLost) return false
  appPlaceState.token = token
  return true
}
