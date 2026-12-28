// An ID for a new file or copy. With it, a repeated request can not make a second
// file: Google answers the repeat with 409.

import { sendGoogleDriveRequest } from './sendGoogleDriveRequest.js'

export async function askForNewDriveFileId(accessToken) {
  const response = await sendGoogleDriveRequest(accessToken, 'drive/v3/files/generateIds?count=1&fields=ids', 'drive_new_id')
  return (await response.json()).ids[0]
}
