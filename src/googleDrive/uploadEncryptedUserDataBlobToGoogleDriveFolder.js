// Multipart upload of an encrypted user-data blob to the
// body-tracker-user-data folder. Mirrors v1 uploadFile (lines 454-482):
//   - ensures folder exists, gets its id
//   - POSTs FormData with metadata + file to uploadType=multipart endpoint
//   - bearer auth header only; Content-Type is left to the browser
//     so the multipart boundary is auto-generated.
// Note: the upload itself is NOT wrapped in retry (only ensure-folder is).

import { ensureBodyTrackerUserDataFolderExistsOnGoogleDrive } from './ensureBodyTrackerUserDataFolderExistsOnGoogleDrive.js'
import { buildMultipartUploadBodyForEncryptedUserDataFile } from './buildMultipartUploadBodyForEncryptedUserDataFile.js'
import { logStep } from '../logging/logStep.js'

const GOOGLE_DRIVE_UPLOAD_API_URL =
  'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart'

export async function uploadEncryptedUserDataBlobToGoogleDriveFolder(
  accessToken,
  fileName,
  encryptedFileBlob,
  options = {}
) {
  const folderId = await ensureBodyTrackerUserDataFolderExistsOnGoogleDrive(
    accessToken,
    options
  )
  const form = buildMultipartUploadBodyForEncryptedUserDataFile(
    fileName,
    folderId,
    encryptedFileBlob
  )
  logStep('Uploading the backup to Google Drive', { 'size in KB': Math.ceil(encryptedFileBlob.size / 1024) || 0 })
  const response = await fetch(GOOGLE_DRIVE_UPLOAD_API_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    body: form
  })
  logStep('Google Drive answered the upload', { 'answer number': response.status })
  if (!response.ok) {
    throw new Error(`Upload failed: ${response.status} ${response.statusText}`)
  }
  return await response.json()
}
