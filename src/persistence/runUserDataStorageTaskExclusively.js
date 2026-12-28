// Runs read-change-write work on the stored user data one task at a time, in
// call order. Saves and background Drive merges both go through here, so
// neither can overwrite the other's result. Resolves or rejects with the
// task's own outcome; a failed task does not block later ones. A task must
// not call this function itself (it would wait for itself forever).
// The lock is the browser's, so that another tab can wait until all tasks that
// were begun here are finished (see src/oneTab/appPlaceState.js).

import { appPlaceState } from '../oneTab/appPlaceState.js'
import { buildSavingLockName } from '../oneTab/buildSavingLockName.js'

export function runUserDataStorageTaskExclusively(storageTask) {
  return navigator.locks.request(buildSavingLockName(appPlaceState.token), () => storageTask())
}
