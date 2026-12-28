// Keeps the key of the stored data for the session, so that it is calculated once per
// login and not for every save. Call this before the slow work, and keepKey only for a
// key that has opened or encrypted the stored data. After a logout that came between,
// nothing is kept.

import { countEndedSessions, writeSessionKeyState } from './encryptedUserDataSessionPasscodeState.js'

export function createSessionKeyKeeper() {
  const endedSessionCountBefore = countEndedSessions()
  return function keepKey({ passcode, salt, encryptionKey }) {
    if (countEndedSessions() === endedSessionCountBefore) writeSessionKeyState({ passcode, salt, encryptionKey })
  }
}
