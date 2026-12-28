// Copies a file on Google Drive, without an upload. The marks go into the same
// request: otherwise a copy of the active file would be a second active file until the
// next request arrives. Gives back the description of the copy.
//   newCopy: { name, marks: { role, day, keptFrom } }, see readDriveFileDescription.js

import { askForNewDriveFileId } from './askForNewDriveFileId.js'
import { DRIVE_FILE_FIELDS, readDriveFileDescription } from './readDriveFileDescription.js'
import { readDriveFile } from './readDriveFile.js'
import { sendGoogleDriveRequest } from './sendGoogleDriveRequest.js'

export async function copyDriveFile(accessToken, fileId, { name, marks }) {
  const newId = await askForNewDriveFileId(accessToken)
  try {
    const response = await sendGoogleDriveRequest(
      accessToken, `drive/v3/files/${encodeURIComponent(fileId)}/copy?fields=${DRIVE_FILE_FIELDS}`, 'drive_copy',
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: newId, name, appProperties: marks }) }
    )
    return readDriveFileDescription(await response.json())
  } catch (driveProblem) {
    if (driveProblem.code === 'idIsUsed') return readDriveFile(accessToken, newId)
    throw driveProblem
  }
}
