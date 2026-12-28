// Validates the supplied passcode by attempting to decrypt the stored
// blob. ONLY on a successful decrypt does the passcode get written into
// the in-memory session. This prevents a wrong PIN from being mistaken
// for a valid session.
//
// Returns null when no encrypted data exists yet (first-time user); in
// that case the session is NOT set — the caller is expected to follow up
// with the "create passcode" flow (setEncryptedUserDataSessionPasscode +
// saveDecryptedUserDataToIndexedDbWithPasscode).
//
// Mirrors v1's loginWithPasscode.

import { loadDecryptedUserDataFromIndexedDbWithPasscode } from './loadDecryptedUserDataFromIndexedDbWithPasscode.js'
import { checkWhetherLocalEncryptedUserDataExists } from './checkWhetherLocalEncryptedUserDataExists.js'
import { setEncryptedUserDataSessionPasscode } from './setEncryptedUserDataSessionPasscode.js'
import { logProblem } from '../logging/logProblem.js'
import { logStep } from '../logging/logStep.js'

export async function loginWithPasscodeAndLoadDecryptedUserData(passcode) {
  const dataExists = await checkWhetherLocalEncryptedUserDataExists()
  if (!dataExists) {
    logStep('There is no data to log in to')
    return null
  }

  logStep('Trying the passcode')
  let userData
  try {
    userData = await loadDecryptedUserDataFromIndexedDbWithPasscode(passcode)
  } catch (openingError) {
    logProblem('The data could not be opened', openingError)
    throw openingError
  }
  // Decrypt succeeded — passcode is valid; commit it to session.
  setEncryptedUserDataSessionPasscode(passcode)
  logStep('The passcode is right, the data is open')
  return userData
}
