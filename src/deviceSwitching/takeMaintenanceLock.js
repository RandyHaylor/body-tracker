// Only one device at a time renames and removes backups on Google Drive. It holds a lock
// file, which counts for 60 seconds after Google saved it (user, 2026-12-30). An older one
// is a leftover: its device was closed or lost its connection.
//
// Google Drive lets two devices make the same file at once. So each makes its own and then
// looks: the one that Google saved first counts, and the other device takes its own away.
// All times are Google's, because the clock of a device can be wrong.
// Should two devices ever get through at the same moment, nothing is lost: they work out
// the same names from the same files.
//
// Returns the ID of this device's lock file, to be removed afterwards, or null if another
// device has the lock.

import { createDriveFile } from '../googleDrive/createDriveFile.js'
import { downloadDriveFile } from '../googleDrive/downloadDriveFile.js'
import { listLockFilesOnDrive } from '../googleDrive/listLockFilesOnDrive.js'
import { removeDriveFile } from '../googleDrive/removeDriveFile.js'

const LOCK_FILE_NAME = 'performing-backup-maintenance'
const LOCKED_MILLISECONDS = 60 * 1000

export async function takeMaintenanceLock(accessToken) {
  const lockText = 'Locked from the time Google Drive saved this file, and 60 seconds after it. Made at ' + new Date().toISOString() + ', ' + globalThis.crypto.randomUUID()
  const ownLock = await createDriveFile(accessToken, { name: LOCK_FILE_NAME, contentText: lockText, marks: { role: 'lock' } })
  const presentTime = Date.parse(ownLock.createdTime)
  const isSaved = await downloadDriveFile(accessToken, ownLock) === lockText

  const otherLocks = (await listLockFilesOnDrive(accessToken)).filter((lockFile) => lockFile.id !== ownLock.id)
  const checkIsLeftover = (lockFile) => presentTime - Date.parse(lockFile.createdTime) > LOCKED_MILLISECONDS
  for (const lockFile of otherLocks.filter(checkIsLeftover)) await removeDriveFile(accessToken, lockFile.id)
  const isAnotherFirst = otherLocks.some(function checkCountsBeforeOwn(lockFile) {
    const millisecondsBefore = presentTime - Date.parse(lockFile.createdTime)
    return !checkIsLeftover(lockFile) && (millisecondsBefore > 0 || (millisecondsBefore === 0 && lockFile.id < ownLock.id))
  })
  if (isSaved && !isAnotherFirst) return ownLock.id
  await removeDriveFile(accessToken, ownLock.id)
  return null
}
