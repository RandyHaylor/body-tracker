// All files on Google Drive that this app marked with a role (see
// readDriveFileDescription.js), wherever the person moved them, without the trash.

import { DRIVE_FILE_FIELDS, readDriveFileDescription } from './readDriveFileDescription.js'
import { sendGoogleDriveRequest } from './sendGoogleDriveRequest.js'

export async function listDriveFilesWithRole(accessToken, role) {
  const foundFiles = []
  let nextPageToken
  do {
    const parameters = new URLSearchParams({
      q: `appProperties has { key='role' and value='${role}' } and trashed=false`,
      fields: `nextPageToken,files(${DRIVE_FILE_FIELDS})`,
      pageSize: '1000',
      ...(nextPageToken ? { pageToken: nextPageToken } : {})
    })
    const response = await sendGoogleDriveRequest(accessToken, 'drive/v3/files?' + parameters, 'drive_list')
    const answerPage = await response.json()
    foundFiles.push(...(answerPage.files || []).map(readDriveFileDescription))
    nextPageToken = answerPage.nextPageToken
  } while (nextPageToken)
  return foundFiles
}
