// Module-private holder for the in-memory session passcode used by the
// encrypted-user-data persistence layer. This is the single backing store
// shared by setEncryptedUserDataSessionPasscode /
// getEncryptedUserDataSessionPasscode / clearEncryptedUserDataSessionPasscode
// / checkWhetherEncryptedUserDataSessionIsLoggedIn.
//
// The passcode is held in a closure and is never written to disk. Lost on
// page reload — user must re-login. Mirrors v1's `let storedSessionPasscode`
// at the top of encryptedUserDataStorageManager.ts.
//
// Deliberate exception to "one exported function per file": this file
// hosts only the shared state primitives that the four session functions
// need to share a single closure variable.

let storedSessionPasscode = null

export function readSessionPasscodeState() {
  return storedSessionPasscode
}

export function writeSessionPasscodeState(value) {
  storedSessionPasscode = value
}
