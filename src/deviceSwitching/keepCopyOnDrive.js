// Keeps the present content of a file on Google Drive as a permanent copy, which the
// schedule never removes. A version is copied only once, also after a lost answer.
// Returns whether the copy is there and whole. Only then may the file be replaced.

import { copyDriveFile } from '../googleDrive/copyDriveFile.js'
import { listDriveFilesWithRole } from '../googleDrive/listDriveFilesWithRole.js'
import { readDayOfDriveFile } from './readDayOfDriveFile.js'

export async function keepCopyOnDrive(accessToken, driveFile) {
  const checkIsWhole = (copiedFile) => Boolean(copiedFile) && copiedFile.checksum === driveFile.checksum && copiedFile.sizeInBytes === driveFile.sizeInBytes
  const keptFiles = await listDriveFilesWithRole(accessToken, 'kept')
  if (keptFiles.some((keptFile) => keptFile.keptFrom === driveFile.version && checkIsWhole(keptFile))) return true
  const calendarDate = readDayOfDriveFile(driveFile)
  return checkIsWhole(await copyDriveFile(accessToken, driveFile.id, {
    name: `body-tracker-kept-${calendarDate}.btenc`, marks: { role: 'kept', day: calendarDate, keptFrom: driveFile.version }
  }))
}
