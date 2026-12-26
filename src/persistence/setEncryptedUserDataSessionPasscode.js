// Stores the passcode in module-scoped memory for the current session.
// Called after a successful loginWithPasscode, or directly by the
// "create passcode" flow for first-time users (just before the initial
// saveDecryptedUserDataToIndexedDbWithPasscode). Mirrors v1's
// setStoredSessionPasscode.

import { writeSessionPasscodeState } from './encryptedUserDataSessionPasscodeState.js'

export function setEncryptedUserDataSessionPasscode(passcode) {
  writeSessionPasscodeState(passcode)
}
