// There were several files in use on Google Drive and the user chose one: the others
// become backups that stay (-bak). If one is already there as such a backup with the same
// content, only that one stays, and the other goes to Google Drive's trash.
//   otherFiles: descriptions of the files that were not chosen
// Returns the IDs of the backups, in the same order.

import { changeDriveFileDetails } from '../googleDrive/changeDriveFileDetails.js'
import { listDataFilesOnDrive } from '../googleDrive/listDataFilesOnDrive.js'
import { chooseBackupName } from './chooseBackupName.js'
import { readDayOfDriveFile } from './readDayOfDriveFile.js'

export async function useOneDriveFile(accessToken, otherFiles) {
  const backupIds = []
  for (const otherFile of otherFiles) {
    const { name, sameFile } = chooseBackupName(otherFile, await listDataFilesOnDrive(accessToken))
    await changeDriveFileDetails(accessToken, otherFile.id, sameFile ? { trashed: true } : { name, appProperties: { role: 'kept', day: readDayOfDriveFile(otherFile) } })
    backupIds.push(sameFile ? sameFile.id : otherFile.id)
  }
  return backupIds
}
