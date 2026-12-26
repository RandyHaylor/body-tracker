// Returns the in-memory session passcode. Throws if no passcode is set
// (user not logged in). Mirrors v1's getStoredSessionPasscode.

import { readSessionPasscodeState } from './encryptedUserDataSessionPasscodeState.js'

export function getEncryptedUserDataSessionPasscode() {
  const passcode = readSessionPasscodeState()
  if (passcode === null) {
    throw new Error('No session passcode - user not logged in')
  }
  return passcode
}
