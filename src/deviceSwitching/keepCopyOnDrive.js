// Keeps the present content of the file in use as a backup that the schedule never
// removes. The same content is copied only once, also after a lost answer.
// Returns whether the copy is there and whole. Only then may the file be replaced.

import { copyDriveFile } from '../googleDrive/copyDriveFile.js'
import { listDataFilesOnDrive } from '../googleDrive/listDataFilesOnDrive.js'
import { chooseBackupName } from './chooseBackupName.js'
import { readDayOfDriveFile } from './readDayOfDriveFile.js'

export async function keepCopyOnDrive(accessToken, driveFile) {
  const { name, sameFile } = chooseBackupName(driveFile, await listDataFilesOnDrive(accessToken))
  if (sameFile) return true
  const copiedFile = await copyDriveFile(accessToken, driveFile.id, { name, marks: { role: 'kept', day: readDayOfDriveFile(driveFile) } })
  return Boolean(copiedFile) && copiedFile.checksum === driveFile.checksum && copiedFile.sizeInBytes === driveFile.sizeInBytes
}
