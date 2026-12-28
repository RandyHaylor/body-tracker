// Before the first save of a day, the active file of the former day is copied, and the
// schedule decides which backups may go. They go to Google Drive's trash.
//   activeFile: as it is before the save
// A copy that Google refuses does not stop the save: then this day has no backup. Any
// other problem does, and the next try makes the copy.

import { changeDriveFileDetails } from '../googleDrive/changeDriveFileDetails.js'
import { copyDriveFile } from '../googleDrive/copyDriveFile.js'
import { listDriveFilesWithRole } from '../googleDrive/listDriveFilesWithRole.js'
import { convertIsoTimestampToLocalCalendarDateString } from '../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { logProblem } from '../logging/logProblem.js'
import { logStep } from '../logging/logStep.js'
import { listBackupsToRemove } from './listBackupsToRemove.js'
import { readDayOfDriveFile } from './readDayOfDriveFile.js'

async function removeOldBackups(accessToken, backups) {
  const idsToRemove = listBackupsToRemove(backups)
  for (const backupId of idsToRemove) {
    try {
      await changeDriveFileDetails(accessToken, backupId, { trashed: true })
    } catch (driveProblem) {
      logProblem('A backup could not be removed. The next day tries again', driveProblem)
      return
    }
  }
  logStep('Backups moved to the trash by the schedule', { 'files': idsToRemove.length })
}

export async function makeDailyBackupOnDrive(accessToken, activeFile) {
  const calendarDate = readDayOfDriveFile(activeFile)
  if (calendarDate >= convertIsoTimestampToLocalCalendarDateString(new Date().toISOString())) return
  const backups = await listDriveFilesWithRole(accessToken, 'backup')
  if (backups.some((oneBackup) => oneBackup.day === calendarDate)) return
  try {
    backups.push(await copyDriveFile(accessToken, activeFile.id, {
      name: `body-tracker-backup-${calendarDate}.btenc`, marks: { role: 'backup', day: calendarDate }
    }))
  } catch (driveProblem) {
    if (driveProblem.code !== 'refused') throw driveProblem
    logProblem('Google Drive did not make the backup of the day', driveProblem)
    return
  }
  logStep('The backup of the former day is made')
  await removeOldBackups(accessToken, backups)
}
