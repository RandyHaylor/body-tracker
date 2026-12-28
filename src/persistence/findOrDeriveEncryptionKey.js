// The key for a passcode and a salt (base64 text): the one that the session keeps, if it
// is for both, else a new one. Calculating one can take seconds on a phone.

import { convertBase64TextToBytes } from '../encryption/convertBase64TextToBytes.js'
import { deriveAesGcmKeyFromUserPasscodeAndSalt } from '../encryption/deriveAesGcmKeyFromUserPasscodeAndSalt.js'
import { checkWhetherPasscodesAreEqual } from '../security/checkWhetherPasscodesAreEqual.js'
import { readSessionKeyState } from './encryptedUserDataSessionPasscodeState.js'

export async function findOrDeriveEncryptionKey(passcode, salt) {
  const sessionKey = readSessionKeyState()
  if (sessionKey && sessionKey.salt === salt && checkWhetherPasscodesAreEqual(sessionKey.passcode, passcode)) return sessionKey.encryptionKey
  return deriveAesGcmKeyFromUserPasscodeAndSalt(passcode, convertBase64TextToBytes(salt))
}
