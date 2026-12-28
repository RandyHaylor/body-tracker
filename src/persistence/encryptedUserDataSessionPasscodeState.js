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
// With it, the key of the stored data: { passcode, salt, encryptionKey }. It goes
// whenever the passcode goes or changes.
//
// Deliberate exception to "one exported function per file": this file
// hosts only the shared state primitives that the session functions
// need to share the same closure variables.

let storedSessionPasscode = null
let storedSessionKey = null
let endedSessionCount = 0

export function readSessionPasscodeState() {
  return storedSessionPasscode
}

export function writeSessionPasscodeState(value) {
  storedSessionPasscode = value
  if (value === null) endedSessionCount++
  if (storedSessionKey?.passcode !== value) storedSessionKey = null
}

export function readSessionKeyState() {
  return storedSessionKey
}

export function writeSessionKeyState(value) {
  storedSessionKey = value
}

// Changes with every logout, so that slow work can tell whether one came between.
export function countEndedSessions() {
  return endedSessionCount
}
