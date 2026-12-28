// Deletes everything about the user from this device's storage: the encrypted
// data, its salt, a stashed incoming backup, and the device settings. The
// settings hold the Google token and the sync flag; if they survived, the next
// profile made on this device would upload to the previous user's Drive.
// Mirrors v1, where every wipe deleted the user data and the device settings.
// The in-memory session is ended separately (src/app/endUserSession.js).
// Exclusive, so a save already running finishes first and is wiped too. All of it
// or nothing.

import { changeValuesInOneTransaction } from '../indexedDbKeyValueStore/changeValuesInOneTransaction.js'
import { clearAllApplicationLogEntries } from '../logging/applicationLogEntryStoreState.js'
import { applySecureKeyboardSettings } from '../secureInput/secureKeyboardSettingsState.js'
import { runUserDataStorageTaskExclusively } from './runUserDataStorageTaskExclusively.js'
import { logStep } from '../logging/logStep.js'

const USER_KEYS = ['user-data-encrypted', 'user-salt', 'toMerge', 'device-specific-user-settings']

export function wipeAllLocallyStoredUserData() {
  return runUserDataStorageTaskExclusively(async function deleteAllStoredUserData() {
    await changeValuesInOneTransaction(USER_KEYS.map((oneKey) => ({ key: oneKey, isDeleted: true })))
    applySecureKeyboardSettings(null)
    clearAllApplicationLogEntries()
    logStep('All data on this device was deleted, and the log before this line')
  })
}
