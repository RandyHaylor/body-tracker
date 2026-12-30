// Before the first save of a day, the active file of the former day is copied. That does
// not need the lock: the copy must be there before the file is replaced. Afterwards the
// backups are due for the schedule (performBackupMaintenance.js).
//   activeFile: as it is before the save
// A copy that Google refuses does not stop the save: then this day has no backup. Any
// other problem does, and the next try makes the copy.

import { buildDataFileName } from '../googleDrive/buildDataFileName.js'
import { copyDriveFile } from '../googleDrive/copyDriveFile.js'
import { listDataFilesOnDrive } from '../googleDrive/listDataFilesOnDrive.js'
import { convertIsoTimestampToLocalCalendarDateString } from '../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { logProblem } from '../logging/logProblem.js'
import { logStep } from '../logging/logStep.js'
import { changeDriveSyncState } from '../persistence/changeDriveSyncState.js'
import { readDataFileNameParts } from './readDataFileNameParts.js'
import { readDayOfDriveFile } from './readDayOfDriveFile.js'

export async function makeDailyBackupOnDrive(accessToken, activeFile) {
  const calendarDate = readDayOfDriveFile(activeFile)
  if (calendarDate >= convertIsoTimestampToLocalCalendarDateString(new Date().toISOString())) return
  await changeDriveSyncState({ backupsAreDue: true })
  if ((await listDataFilesOnDrive(accessToken)).some(({ role, day }) => role === 'backup' && day === calendarDate)) return
  try {
    await copyDriveFile(accessToken, activeFile.id, {
      name: buildDataFileName({ ...readDataFileNameParts(activeFile), tier: 'daily' }), marks: { role: 'backup', day: calendarDate }
    })
    logStep('The backup of the former day is made')
  } catch (driveProblem) {
    if (driveProblem.code !== 'refused') throw driveProblem
    logProblem('Google Drive did not make the backup of the day', driveProblem)
  }
}
