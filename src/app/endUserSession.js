// Removes the passcode and the decrypted user data from memory. Call on logout
// and after every wipe, before showing the next screen. After a wipe the
// device settings are gone from storage, so their in-memory copy goes too.
// (JavaScript cannot overwrite the old values; dropping every reference lets
// the browser discard them.)

import { setWhetherAppIsUnlockedForLog } from '../logging/applicationLogEntryStoreState.js'
import { clearEncryptedUserDataSessionPasscode } from '../persistence/clearEncryptedUserDataSessionPasscode.js'
import { logStep } from '../logging/logStep.js'

export function endUserSession(applicationState, options = {}) {
  clearEncryptedUserDataSessionPasscode()
  setWhetherAppIsUnlockedForLog(false)
  logStep('Logged out: the passcode and the opened data are out of memory')
  applicationState.userData = null
  applicationState.rootTopics = []
  // It can hold the opened data from Google Drive.
  applicationState.driveComparison = null
  applicationState.menuOpenedOn = null
  if (options.storedDataWasWiped) applicationState.deviceSpecificSettings = null
}
