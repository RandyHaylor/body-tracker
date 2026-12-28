// Notes that this device is in step with Google Drive: what is in this stored record is
// also in the active file. A record is recognized by its iv, which is new for every
// save, so no clock can make a change look as if it was on Drive already.
//   exportTimestamp: up to when changes count as saved, for Home and "Export data".
//                    Without it, that stays as it is
//   moreFields: { fileId, version, ... } for the drive sync state

import { changeValuesInOneTransaction } from '../indexedDbKeyValueStore/changeValuesInOneTransaction.js'
import { completeDriveSyncState } from '../persistence/completeDriveSyncState.js'
import { DRIVE_SYNC_STATE_KEY } from '../persistence/driveSyncStateKey.js'

const DEVICE_SPECIFIC_USER_SETTINGS_KEY = 'device-specific-user-settings'

export async function noteThatDriveHasRecord(storedRecord, { exportTimestamp, moreFields = {} } = {}) {
  const changedFields = { ...moreFields, recordOnDrive: storedRecord.iv, dataIdOnDrive: storedRecord.dataId, lastSyncTimestamp: new Date().toISOString() }
  await changeValuesInOneTransaction([
    { key: DRIVE_SYNC_STATE_KEY, buildValue: (storedState) => ({ ...completeDriveSyncState(storedState), ...changedFields }) },
    ...(exportTimestamp
      ? [{ key: DEVICE_SPECIFIC_USER_SETTINGS_KEY, buildValue: (storedSettings) => ({ ...storedSettings, lastGoogleDriveExportTimestamp: exportTimestamp }) }]
      : [])
  ])
}
