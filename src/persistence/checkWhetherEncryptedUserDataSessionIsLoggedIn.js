// Returns true iff a session passcode is currently held in memory.
// Mirrors v1's isLoggedIn.

import { readSessionPasscodeState } from './encryptedUserDataSessionPasscodeState.js'

export function checkWhetherEncryptedUserDataSessionIsLoggedIn() {
  return readSessionPasscodeState() !== null
}
