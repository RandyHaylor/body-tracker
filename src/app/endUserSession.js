// Removes the passcode and the decrypted user data from memory. Call on logout
// and after every wipe, before showing the next screen. After a wipe the
// device settings are gone from storage, so their in-memory copy goes too.
// (JavaScript cannot overwrite the old values; dropping every reference lets
// the browser discard them.)

import { clearEncryptedUserDataSessionPasscode } from '../persistence/clearEncryptedUserDataSessionPasscode.js'

export function endUserSession(applicationState, options = {}) {
  clearEncryptedUserDataSessionPasscode()
  applicationState.userData = null
  applicationState.rootTopics = []
  if (options.storedDataWasWiped) applicationState.deviceSpecificSettings = null
}
