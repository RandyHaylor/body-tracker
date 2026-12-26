// Lists files in the body-tracker-user-data folder whose names contain the
// 'body-tracker-data' prefix. Mirrors v1 listFiles + getGoogleDriveFileList
// (lines 484-515, 535-537). Single fetch — not retried.

import { ensureBodyTrackerUserDataFolderExistsOnGoogleDrive } from './ensureBodyTrackerUserDataFolderExistsOnGoogleDrive.js'

const GOOGLE_DRIVE_API_BASE_URL = 'https://www.googleapis.com/drive/v3/files'
const NAME_PREFIX = 'body-tracker-data'

export async function listAllBodyTrackerDataFilesInGoogleDriveFolder(
  accessToken,
  options = {}
) {
  const folderId = await ensureBodyTrackerUserDataFolderExistsOnGoogleDrive(
    accessToken,
    options
  )
  const params = new URLSearchParams()
  params.append('fields', 'files(id, name, modifiedTime, size)')
  params.append('orderBy', 'modifiedTime desc')
  params.append(
    'q',
    `'${folderId}' in parents and trashed=false and name contains "${NAME_PREFIX}"`
  )

  const requestUrl = `${GOOGLE_DRIVE_API_BASE_URL}?${params.toString()}`
  const response = await fetch(requestUrl, {
    headers: { Authorization: `Bearer ${accessToken}` }
  })
  if (!response.ok) {
    throw new Error(
      `List files failed: ${response.status} ${response.statusText}`
    )
  }
  const result = await response.json()
  return result.files || []
}
