// The lock files on Google Drive, see takeMaintenanceLock.js.

import { DRIVE_FILE_FIELDS, readDriveFileDescription } from './readDriveFileDescription.js'
import { sendGoogleDriveRequest } from './sendGoogleDriveRequest.js'

export async function listLockFilesOnDrive(accessToken) {
  const parameters = new URLSearchParams({
    q: "appProperties has { key='role' and value='lock' } and trashed=false", fields: `files(${DRIVE_FILE_FIELDS})`, pageSize: '1000'
  })
  const response = await sendGoogleDriveRequest(accessToken, 'drive/v3/files?' + parameters, 'drive_list')
  return ((await response.json()).files || []).map(readDriveFileDescription)
}
