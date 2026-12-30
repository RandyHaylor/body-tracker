// All data files of the app on Google Drive, wherever the person moved them, without the
// trash: found by their name, or by the app's mark if the name was changed. See
// readDriveFileDescription.js for what is given back.

import { DRIVE_FILE_FIELDS, readDriveFileDescription } from './readDriveFileDescription.js'
import { sendGoogleDriveRequest } from './sendGoogleDriveRequest.js'

const SEARCH_TEXT = '(' + ["name contains 'bodytrackerdata'"]
  .concat(['active', 'backup', 'kept'].map((oneRole) => `appProperties has { key='role' and value='${oneRole}' }`)).join(' or ') + ') and trashed=false'

export async function listDataFilesOnDrive(accessToken) {
  const foundFiles = []
  let nextPageToken
  do {
    const parameters = new URLSearchParams({
      q: SEARCH_TEXT,
      fields: `nextPageToken,files(${DRIVE_FILE_FIELDS})`,
      pageSize: '1000',
      ...(nextPageToken ? { pageToken: nextPageToken } : {})
    })
    const response = await sendGoogleDriveRequest(accessToken, 'drive/v3/files?' + parameters, 'drive_list')
    const answerPage = await response.json()
    foundFiles.push(...(answerPage.files || []).map(readDriveFileDescription).filter((driveFile) => driveFile.role))
    nextPageToken = answerPage.nextPageToken
  } while (nextPageToken)
  return foundFiles
}
