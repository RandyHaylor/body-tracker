// Changes details of a file on Google Drive, not its content.
//   changedDetails: { trashed: true } moves it to the trash, which Google empties after
//   30 days; { name } renames it; { appProperties: { role } } changes a mark, the other marks stay

import { sendGoogleDriveRequest } from './sendGoogleDriveRequest.js'

export async function changeDriveFileDetails(accessToken, fileId, changedDetails) {
  await sendGoogleDriveRequest(
    accessToken, `drive/v3/files/${encodeURIComponent(fileId)}?fields=id`, 'drive_details',
    { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(changedDetails) }
  )
}
