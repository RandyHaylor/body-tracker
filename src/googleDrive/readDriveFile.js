// What Google says about one file, see readDriveFileDescription.js. Null if it is
// gone or in the trash.

import { DRIVE_FILE_FIELDS, readDriveFileDescription } from './readDriveFileDescription.js'
import { sendGoogleDriveRequest } from './sendGoogleDriveRequest.js'

export async function readDriveFile(accessToken, fileId) {
  try {
    const response = await sendGoogleDriveRequest(
      accessToken, `drive/v3/files/${encodeURIComponent(fileId)}?fields=${DRIVE_FILE_FIELDS}`, 'drive_information'
    )
    const driveFile = readDriveFileDescription(await response.json())
    return driveFile.isInTrash ? null : driveFile
  } catch (driveProblem) {
    if (driveProblem.code === 'missing') return null
    throw driveProblem
  }
}
