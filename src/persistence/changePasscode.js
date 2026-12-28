// Encrypts the data on this device again with a new passcode and a new salt. The data
// keeps its IDs. Returns { status: 'changed' | 'wrongPasscode' }; a wrong passcode is
// not counted. Throws if it could not be stored: then nothing has changed.

import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'
import { openEncryptedRecord } from './openEncryptedRecord.js'
import { runUserDataStorageTaskExclusively } from './runUserDataStorageTaskExclusively.js'
import { storeUserDataWithPasscode } from './storeUserDataWithPasscode.js'
import { logStep } from '../logging/logStep.js'

const ENCRYPTED_DATA_KEY = 'user-data-encrypted'

export function changePasscode(currentPasscode, newPasscode) {
  return runUserDataStorageTaskExclusively(async function encryptWithNewPasscode() {
    let userData
    try {
      userData = await openEncryptedRecord(await getValueByKeyFromIndexedDbKeyValueStore(ENCRYPTED_DATA_KEY), currentPasscode)
    } catch (openingError) {
      if (openingError.code !== 'WRONG_PIN') throw openingError
      logStep('The passcode was not changed: the present one is wrong')
      return { status: 'wrongPasscode' }
    }
    await storeUserDataWithPasscode(userData, newPasscode)
    logStep('The passcode was changed')
    return { status: 'changed' }
  })
}
