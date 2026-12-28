// The content of a file as text, exactly the version that driveFile describes. Null if
// what arrived is something else: a bad download, or another device saved meanwhile.
// So a file is only called damaged if it really is like that on Google Drive.

import { sendGoogleDriveRequest } from './sendGoogleDriveRequest.js'
import { checkWhetherDriveFileIsWhole } from './checkWhetherDriveFileIsWhole.js'
import { GoogleDriveProblem } from './googleDriveProblem.js'
import { logStep } from '../logging/logStep.js'

export async function downloadDriveFile(accessToken, driveFile) {
  const response = await sendGoogleDriveRequest(
    accessToken, `drive/v3/files/${encodeURIComponent(driveFile.id)}?alt=media`, 'drive_download'
  )
  let contentBytes
  try {
    contentBytes = new Uint8Array(await response.arrayBuffer())
  } catch (downloadError) {
    throw new GoogleDriveProblem('noConnection')
  }
  logStep('Downloaded', { 'size in KB': Math.ceil(contentBytes.length / 1024) })
  return await checkWhetherDriveFileIsWhole(driveFile, contentBytes) ? new TextDecoder().decode(contentBytes) : null
}
