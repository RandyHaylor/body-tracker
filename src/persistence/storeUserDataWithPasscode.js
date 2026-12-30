// Puts user data in place of the data on this device: restored, replaced or merged
// data, or the same data with a new passcode. Everything that belongs together is
// stored in one transaction. If it fails, or the app is closed in the middle, the
// former data is still there and opens with the former passcode.
//
//   userData: stored with the IDs it has. MUTATES its `lastChangedTimestamp`
//   options:
//     salt                   the one to keep; without it, a new random one
//     driveSyncState         fields to change (see completeDriveSyncState.js). The
//                            former salts are kept up here
//     changedDeviceSettings  device settings to change. Those that travel with the
//                            data are copied from it
//     currentTime            when the data changed; by default now
//
// The caller holds runUserDataStorageTaskExclusively. Afterwards the session has the
// passcode and its key, unless the user logged out meanwhile. Returns the stored record.

import { changeValuesInOneTransaction } from '../indexedDbKeyValueStore/changeValuesInOneTransaction.js'
import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'
import { writeAppSettingsIntoDeviceSettings } from '../options/writeAppSettingsIntoDeviceSettings.js'
import { completeDriveSyncState } from './completeDriveSyncState.js'
import { DRIVE_SYNC_STATE_KEY } from './driveSyncStateKey.js'
import { createSessionKeyKeeper } from './createSessionKeyKeeper.js'
import { countEndedSessions } from './encryptedUserDataSessionPasscodeState.js'
import { encryptUserDataIntoRecord } from './encryptUserDataIntoRecord.js'
import { setEncryptedUserDataSessionPasscode } from './setEncryptedUserDataSessionPasscode.js'
import { logStep } from '../logging/logStep.js'

const ENCRYPTED_DATA_KEY = 'user-data-encrypted'
const DEVICE_SPECIFIC_USER_SETTINGS_KEY = 'device-specific-user-settings'

// Of the same data only: they tell a passcode changed here from one changed elsewhere.
function listFormerSalts(formerSalts, formerRecord, storedRecord) {
  if (formerRecord?.dataId !== storedRecord.dataId) return []
  return [...new Set([...formerSalts, formerRecord.salt])].filter((oneSalt) => oneSalt !== storedRecord.salt)
}

export async function storeUserDataWithPasscode(userData, passcode, {
  salt, driveSyncState = {}, changedDeviceSettings = {}, currentTime = new Date().toISOString()
} = {}) {
  const formerEndedSessionCount = countEndedSessions()
  const keepKey = createSessionKeyKeeper()
  const formerRecord = await getValueByKeyFromIndexedDbKeyValueStore(ENCRYPTED_DATA_KEY)
  userData.lastChangedTimestamp = currentTime
  let encryptionKey = null
  const storedRecord = await encryptUserDataIntoRecord(userData, passcode, { salt, onKeyFound(foundKey) { encryptionKey = foundKey } })

  await changeValuesInOneTransaction([
    { key: ENCRYPTED_DATA_KEY, value: storedRecord },
    {
      key: DRIVE_SYNC_STATE_KEY,
      buildValue(storedState) {
        const formerState = completeDriveSyncState(storedState)
        // Other data was never uploaded.
        const uploadsOfOtherData = formerRecord?.dataId === storedRecord.dataId ? {} : { uploadTimestamps: [], contentOnDrive: null }
        return { ...formerState, ...uploadsOfOtherData, ...driveSyncState, formerSalts: listFormerSalts(formerState.formerSalts, formerRecord, storedRecord) }
      }
    },
    {
      key: DEVICE_SPECIFIC_USER_SETTINGS_KEY,
      buildValue: (storedSettings) => ({ ...writeAppSettingsIntoDeviceSettings(storedSettings, userData), ...changedDeviceSettings })
    }
  ])
  logStep('The data is stored on this device', {
    'size in KB': Math.ceil(storedRecord.ciphertext.length / 1024), 'new ID': formerRecord?.dataId !== storedRecord.dataId, 'new salt': formerRecord?.salt !== storedRecord.salt
  })
  if (countEndedSessions() === formerEndedSessionCount) {
    setEncryptedUserDataSessionPasscode(passcode)
    keepKey({ passcode, salt: storedRecord.salt, encryptionKey })
  }
  return storedRecord
}
