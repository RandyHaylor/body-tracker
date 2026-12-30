// Deletes a file on Google Drive for good. Only for the app's own lock files: data files
// go to the trash (changeDriveFileDetails.js).

import { sendGoogleDriveRequest } from './sendGoogleDriveRequest.js'

export async function removeDriveFile(accessToken, fileId) {
  try {
    await sendGoogleDriveRequest(accessToken, `drive/v3/files/${encodeURIComponent(fileId)}`, 'drive_remove', { method: 'DELETE' })
  } catch (driveProblem) {
    if (driveProblem.code !== 'missing') throw driveProblem
  }
}
