// Changes only the given fields of what this device knows about its sync with Google
// Drive (see completeDriveSyncState.js).

import { changeValuesInOneTransaction } from '../indexedDbKeyValueStore/changeValuesInOneTransaction.js'
import { completeDriveSyncState } from './completeDriveSyncState.js'
import { DRIVE_SYNC_STATE_KEY } from './driveSyncStateKey.js'

export async function changeDriveSyncState(changedFields) {
  await changeValuesInOneTransaction([{
    key: DRIVE_SYNC_STATE_KEY, buildValue: (storedState) => ({ ...completeDriveSyncState(storedState), ...changedFields })
  }])
}
