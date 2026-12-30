// The name of a file as a backup: its own name with -bak. If that is taken by a file with
// the same content, that is the backup already. If it is taken by another one, -bak2,
// -bak3 and so on.
//   dataFiles: all on Google Drive, see listDataFilesOnDrive.js
// Returns { name, sameFile }: sameFile is the backup that is there already, or undefined.

import { buildDataFileName } from '../googleDrive/buildDataFileName.js'
import { parseDataFileName } from '../googleDrive/parseDataFileName.js'
import { readDataFileNameParts } from './readDataFileNameParts.js'

export function chooseBackupName(driveFile, dataFiles) {
  const nameParts = readDataFileNameParts(driveFile)
  const backupsOfFile = dataFiles.filter(function checkIsBackupOfFile(oneFile) {
    const otherParts = parseDataFileName(oneFile.name)
    return oneFile.id !== driveFile.id && otherParts?.backupNumber > 0
      && otherParts.dataId === nameParts.dataId && otherParts.uploadTimestamp === nameParts.uploadTimestamp
  })
  const takenNumbers = backupsOfFile.map((oneFile) => parseDataFileName(oneFile.name).backupNumber)
  let backupNumber = 1
  while (takenNumbers.includes(backupNumber)) backupNumber++
  return {
    name: buildDataFileName({ ...nameParts, backupNumber }),
    sameFile: backupsOfFile.find((oneFile) => oneFile.contentMark === driveFile.contentMark)
  }
}
