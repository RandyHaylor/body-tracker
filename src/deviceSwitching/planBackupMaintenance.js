// What the schedule changes among the backups on Google Drive. Returns
// { idsToRemove, filesToRename: [{ id, name }] }.
//
// driveFiles: [{ id, role, day, createdTime, name }]
//   role         'backup'. A file with any other role is never named, least of
//                all 'kept', the permanent one-off copies
//   day          'YYYY-MM-DD', the day of the content, written down once when the
//                copy was made
//   createdTime  Google's own time for the file
//   name         see buildDataFileName.js
//
// What is removed is gone for good. So a file is only named if everything about it
// is clear, and a file that isn't clear has no say about the others.

import { addCalendarDaysToDateString } from '../cycles/addCalendarDaysToDateString.js'
import { buildDataFileName } from '../googleDrive/buildDataFileName.js'
import { chooseBackupTiers } from './chooseBackupTiers.js'
import { readDataFileNameParts } from './readDataFileNameParts.js'

function checkIsCalendarDate(dayText) {
  if (typeof dayText !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dayText)) return false
  const parsedDate = new Date(dayText + 'T00:00:00.000Z')
  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === dayText
}

function checkIsClearBackup(driveFile) {
  if (!driveFile || typeof driveFile.id !== 'string' || driveFile.id === '') return false
  if (driveFile.role !== 'backup' || !checkIsCalendarDate(driveFile.day)) return false
  const createdMilliseconds = Date.parse(driveFile.createdTime)
  if (Number.isNaN(createdMilliseconds)) return false
  // The content can't be newer than its copy. Time zones can make it look one day
  // newer; anything more comes from a wrong clock.
  const createdDay = new Date(createdMilliseconds).toISOString().slice(0, 10)
  return driveFile.day <= addCalendarDaysToDateString(createdDay, 1)
}

// Pages of a list can overlap. A file listed twice is one file, and if the two
// don't agree it isn't clear.
function collectClearBackups(driveFiles) {
  const clearBackups = new Map()
  const unclearIds = new Set()
  for (const driveFile of driveFiles) {
    const formerFile = clearBackups.get(driveFile?.id)
    const isSameAsFormer = !formerFile || (formerFile.day === driveFile.day && formerFile.createdTime === driveFile.createdTime)
    if (checkIsClearBackup(driveFile) && isSameAsFormer) clearBackups.set(driveFile.id, driveFile)
    else unclearIds.add(driveFile?.id)
  }
  return [...clearBackups.values()].filter((driveFile) => !unclearIds.has(driveFile.id))
}

// Every device must choose the same copy of a day. Otherwise two devices that
// tidy up at once could each remove the other's.
function compareByCreationThenId(oneFile, otherFile) {
  const millisecondsBetween = Date.parse(oneFile.createdTime) - Date.parse(otherFile.createdTime)
  return millisecondsBetween || (oneFile.id < otherFile.id ? -1 : 1)
}

export function planBackupMaintenance(driveFiles) {
  const clearBackups = collectClearBackups(driveFiles)
  const tiersByDate = chooseBackupTiers(clearBackups.map((driveFile) => driveFile.day))
  const keptFileOfDay = new Map()
  for (const driveFile of [...clearBackups].sort(compareByCreationThenId)) {
    if (tiersByDate.has(driveFile.day) && !keptFileOfDay.has(driveFile.day)) keptFileOfDay.set(driveFile.day, driveFile)
  }
  return {
    idsToRemove: clearBackups.filter((driveFile) => keptFileOfDay.get(driveFile.day)?.id !== driveFile.id).map((driveFile) => driveFile.id),
    filesToRename: [...keptFileOfDay.values()]
      .map((driveFile) => ({ id: driveFile.id, formerName: driveFile.name, name: buildDataFileName({ ...readDataFileNameParts(driveFile), tier: tiersByDate.get(driveFile.day) }) }))
      .filter(({ formerName, name }) => formerName !== name)
      .map(({ id, name }) => ({ id, name }))
  }
}
