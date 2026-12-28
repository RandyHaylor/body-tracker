// Whether this device has changes that are not on Google Drive yet.

import { readDriveSyncState } from '../persistence/readDriveSyncState.js'
import { readStoredRecord } from './readStoredRecord.js'

export async function checkWhetherChangesWait() {
  const storedRecord = await readStoredRecord()
  return Boolean(storedRecord) && storedRecord.iv !== (await readDriveSyncState()).recordOnDrive
}
