// Saves text as a new file in the app's folder on Google Drive and gives back its
// description.
//   newFile: { name, contentText, marks: { role, day } }, see readDriveFileDescription.js

import { askForNewDriveFileId } from './askForNewDriveFileId.js'
import { ensureBodyTrackerUserDataFolderExistsOnGoogleDrive } from './ensureBodyTrackerUserDataFolderExistsOnGoogleDrive.js'
import { DRIVE_FILE_FIELDS, readDriveFileDescription } from './readDriveFileDescription.js'
import { readDriveFile } from './readDriveFile.js'
import { sendGoogleDriveRequest } from './sendGoogleDriveRequest.js'

export async function createDriveFile(accessToken, { name, contentText, marks }) {
  const folderId = await ensureBodyTrackerUserDataFolderExistsOnGoogleDrive(accessToken)
  const newId = await askForNewDriveFileId(accessToken)
  const uploadForm = new FormData()
  uploadForm.append('metadata', new Blob([JSON.stringify({ id: newId, name, parents: [folderId], appProperties: marks })], { type: 'application/json' }))
  uploadForm.append('file', new Blob([contentText], { type: 'application/octet-stream' }))
  try {
    const response = await sendGoogleDriveRequest(
      accessToken, `upload/drive/v3/files?uploadType=multipart&fields=${DRIVE_FILE_FIELDS}`, 'drive_create', { method: 'POST', body: uploadForm }
    )
    return readDriveFileDescription(await response.json())
  } catch (driveProblem) {
    if (driveProblem.code === 'idIsUsed') return readDriveFile(accessToken, newId)
    throw driveProblem
  }
}
