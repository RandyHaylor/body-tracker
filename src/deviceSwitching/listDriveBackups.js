// The backups and permanent copies on Google Drive, newest first:
// [{ id, kind: 'backup' | 'kept', calendarDate, driveFile }]

import { listDriveFilesWithRole } from '../googleDrive/listDriveFilesWithRole.js'
import { readDayOfDriveFile } from './readDayOfDriveFile.js'

export async function listDriveBackups(accessToken) {
  const foundFiles = [...await listDriveFilesWithRole(accessToken, 'backup'), ...await listDriveFilesWithRole(accessToken, 'kept')]
  return foundFiles
    .map((driveFile) => ({ id: driveFile.id, kind: driveFile.role, calendarDate: driveFile.day || readDayOfDriveFile(driveFile), driveFile }))
    .sort((oneBackup, otherBackup) => otherBackup.calendarDate.localeCompare(oneBackup.calendarDate)
      || Date.parse(otherBackup.driveFile.createdTime) - Date.parse(oneBackup.driveFile.createdTime))
}
