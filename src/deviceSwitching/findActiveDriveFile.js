// The one file on Google Drive that carries the changes from device to device. Null if
// there is none. If two devices turned on sync at once there can be two: then the older
// one counts on every device, and otherActiveFiles are the rest.
//   knownFileId: of the file this device used last. A new file can be missing in
//                Google's list for a moment
// Returns { activeFile, otherActiveFiles }.

import { listDriveFilesWithRole } from '../googleDrive/listDriveFilesWithRole.js'
import { readDriveFile } from '../googleDrive/readDriveFile.js'

function compareByAge(oneFile, otherFile) {
  return Date.parse(oneFile.createdTime) - Date.parse(otherFile.createdTime) || (oneFile.id < otherFile.id ? -1 : 1)
}

export async function findActiveDriveFile(accessToken, knownFileId) {
  const listedFiles = (await listDriveFilesWithRole(accessToken, 'active')).sort(compareByAge)
  const fileIds = listedFiles.map((driveFile) => driveFile.id)
  if (knownFileId && !fileIds.includes(knownFileId)) fileIds.push(knownFileId)
  for (const fileId of fileIds) {
    // Asked for itself, because the list can show a former version.
    const driveFile = await readDriveFile(accessToken, fileId)
    if (driveFile?.role === 'active') {
      return { activeFile: driveFile, otherActiveFiles: listedFiles.filter((oneFile) => oneFile.id !== fileId) }
    }
  }
  return { activeFile: null, otherActiveFiles: [] }
}
