// The backups and permanent copies on Google Drive, newest first:
// [{ id, kind: 'backup' | 'kept', calendarDate, driveFile }]

import { listDataFilesOnDrive } from '../googleDrive/listDataFilesOnDrive.js'
import { readDayOfDriveFile } from './readDayOfDriveFile.js'

export async function listDriveBackups(accessToken) {
  return (await listDataFilesOnDrive(accessToken))
    .filter((driveFile) => driveFile.role !== 'active')
    .map((driveFile) => ({ id: driveFile.id, kind: driveFile.role, calendarDate: driveFile.day || readDayOfDriveFile(driveFile), driveFile }))
    .sort((oneBackup, otherBackup) => otherBackup.calendarDate.localeCompare(oneBackup.calendarDate)
      || Date.parse(otherBackup.driveFile.createdTime) - Date.parse(oneBackup.driveFile.createdTime))
}
