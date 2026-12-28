// Returns what this device knows about its sync with Google Drive (see
// completeDriveSyncState.js).

import { getValueByKeyFromIndexedDbKeyValueStore } from '../indexedDbKeyValueStore/getValueByKeyFromIndexedDbKeyValueStore.js'
import { completeDriveSyncState } from './completeDriveSyncState.js'
import { DRIVE_SYNC_STATE_KEY } from './driveSyncStateKey.js'

export async function readDriveSyncState() {
  return completeDriveSyncState(await getValueByKeyFromIndexedDbKeyValueStore(DRIVE_SYNC_STATE_KEY))
}
