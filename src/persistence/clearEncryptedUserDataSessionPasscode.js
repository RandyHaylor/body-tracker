// Clears the in-memory session passcode. Called on logout or lock.
// Does not touch IndexedDB; for that, use wipeAllLocallyStoredUserData.
// Mirrors v1's clearStoredSessionPasscode.

import { writeSessionPasscodeState } from './encryptedUserDataSessionPasscodeState.js'

export function clearEncryptedUserDataSessionPasscode() {
  writeSessionPasscodeState(null)
}
