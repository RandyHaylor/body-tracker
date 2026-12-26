// Async decision: which screen the boot sequence should mount first.
// Takes an injected check function (defaulting to the real persistence
// helper) so tests can run without IndexedDB.

import { checkWhetherLocalEncryptedUserDataExists } from '../../persistence/checkWhetherLocalEncryptedUserDataExists.js'

export async function decideInitialScreenBasedOnLocalDataPresence(checkLocalDataExistsFunction) {
  const checkFunction = checkLocalDataExistsFunction || checkWhetherLocalEncryptedUserDataExists
  const localEncryptedDataIsPresent = await checkFunction()
  if (localEncryptedDataIsPresent) {
    return 'login'
  }
  return 'intro'
}
