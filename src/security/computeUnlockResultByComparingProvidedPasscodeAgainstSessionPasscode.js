// As in v1, unlocking compares with the in-memory session passcode. It does NOT
// re-decrypt the encrypted store. See docs/security/inactivity-lock-spec.md section 4.
// Whatever would open the data must also unlock: a wrong try counts towards erasing it.

import { checkWhetherPasscodesAreEqual } from './checkWhetherPasscodesAreEqual.js'

export function computeUnlockResultByComparingProvidedPasscodeAgainstSessionPasscode(
  providedPasscode,
  sessionPasscode
) {
  return checkWhetherPasscodesAreEqual(providedPasscode, sessionPasscode) ? 'CORRECT' : 'INCORRECT';
}
