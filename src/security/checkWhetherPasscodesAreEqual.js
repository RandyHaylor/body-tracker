// Two passcodes are equal if they give the same key (see
// deriveAesGcmKeyFromUserPasscodeAndSalt.js).

import { convertPasscodeToOneForm } from './convertPasscodeToOneForm.js'

export function checkWhetherPasscodesAreEqual(firstPasscode, secondPasscode) {
  return convertPasscodeToOneForm(firstPasscode) === convertPasscodeToOneForm(secondPasscode)
}
