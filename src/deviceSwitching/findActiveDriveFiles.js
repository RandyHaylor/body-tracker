// The file on Google Drive that is in use (see readDriveFileDescription.js), in a list.
// It is empty if there is none, and has several files if two devices turned on sync at
// once or somebody put another file there: then the user chooses one.
//   knownFileId: of the file this device used last. A new file can be missing in
//                Google's list for a moment

import { listDataFilesOnDrive } from '../googleDrive/listDataFilesOnDrive.js'
import { readDriveFile } from '../googleDrive/readDriveFile.js'

export async function findActiveDriveFiles(accessToken, knownFileId) {
  const fileIds = (await listDataFilesOnDrive(accessToken)).filter((driveFile) => driveFile.role === 'active').map((driveFile) => driveFile.id)
  if (knownFileId && !fileIds.includes(knownFileId)) fileIds.push(knownFileId)
  const activeFiles = []
  for (const fileId of fileIds) {
    // Asked for itself, because the list can show a former state.
    const driveFile = await readDriveFile(accessToken, fileId)
    if (driveFile?.role === 'active') activeFiles.push(driveFile)
  }
  return activeFiles
}
