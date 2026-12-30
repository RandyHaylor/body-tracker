// Saves text as the new content of a file, which keeps its ID, and gives it its new name
// in the same request: the name must never say something else than the content. Gives
// back its description.

import { DRIVE_FILE_FIELDS, readDriveFileDescription } from './readDriveFileDescription.js'
import { sendGoogleDriveRequest } from './sendGoogleDriveRequest.js'

export async function replaceDriveFileContent(accessToken, fileId, { name, contentText }) {
  const uploadForm = new FormData()
  uploadForm.append('metadata', new Blob([JSON.stringify({ name, appProperties: { role: 'active' } })], { type: 'application/json' }))
  uploadForm.append('file', new Blob([contentText], { type: 'application/octet-stream' }))
  const response = await sendGoogleDriveRequest(
    accessToken, `upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=multipart&fields=${DRIVE_FILE_FIELDS}`, 'drive_replace',
    { method: 'PATCH', body: uploadForm }
  )
  return readDriveFileDescription(await response.json())
}
