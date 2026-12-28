// Saves text as the new content of a file, which keeps its ID. Gives back its
// description with the new version.

import { DRIVE_FILE_FIELDS, readDriveFileDescription } from './readDriveFileDescription.js'
import { sendGoogleDriveRequest } from './sendGoogleDriveRequest.js'

export async function replaceDriveFileContent(accessToken, fileId, contentText) {
  const response = await sendGoogleDriveRequest(
    accessToken, `upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media&fields=${DRIVE_FILE_FIELDS}`, 'drive_replace',
    { method: 'PATCH', headers: { 'Content-Type': 'application/octet-stream' }, body: contentText }
  )
  return readDriveFileDescription(await response.json())
}
