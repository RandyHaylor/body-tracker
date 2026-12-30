// Renames the backups on Google Drive as they get older (-daily, -weekly, -4weekly,
// -24weekly), and moves those that the schedule lets go to Google Drive's trash. Only while
// this device has the lock (takeMaintenanceLock.js), and only for 45 of its 60 seconds.
// Returns whether everything is done. If not, the next sync goes on.

import { changeDriveFileDetails } from '../googleDrive/changeDriveFileDetails.js'
import { listDataFilesOnDrive } from '../googleDrive/listDataFilesOnDrive.js'
import { removeDriveFile } from '../googleDrive/removeDriveFile.js'
import { logStep } from '../logging/logStep.js'
import { planBackupMaintenance } from './planBackupMaintenance.js'
import { takeMaintenanceLock } from './takeMaintenanceLock.js'

const WORKING_MILLISECONDS = 45 * 1000

async function listChanges(accessToken) {
  const { idsToRemove, filesToRename } = planBackupMaintenance(await listDataFilesOnDrive(accessToken))
  return [...filesToRename.map(({ id, name }) => [id, { name }]), ...idsToRemove.map((id) => [id, { trashed: true }])]
}

export async function performBackupMaintenance(accessToken) {
  if ((await listChanges(accessToken)).length === 0) return true
  const startTime = Date.now()
  const lockId = await takeMaintenanceLock(accessToken)
  if (!lockId) return false
  try {
    // Another device may have done it just before.
    const changes = await listChanges(accessToken)
    for (const [fileId, changedDetails] of changes) {
      if (Date.now() - startTime > WORKING_MILLISECONDS) return false
      await changeDriveFileDetails(accessToken, fileId, changedDetails)
    }
    logStep('The backups are sorted by the schedule', { 'files': changes.length })
    return true
  } finally {
    await removeDriveFile(accessToken, lockId)
  }
}
