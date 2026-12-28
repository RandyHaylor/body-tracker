// Single GET to drive/v3/files/{fileId}?alt=media. Mirrors v1
// downloadGoogleDriveFile (lines 517-533). Returns the response body
// as text. Not retried.

import { logStep } from '../logging/logStep.js'

const GOOGLE_DRIVE_API_BASE_URL = 'https://www.googleapis.com/drive/v3/files'

export async function downloadGoogleDriveFileContentByFileId(accessToken, fileId) {
  const requestUrl = `${GOOGLE_DRIVE_API_BASE_URL}/${fileId}?alt=media`
  logStep('Downloading a backup from Google Drive')
  const response = await fetch(requestUrl, {
    headers: { Authorization: `Bearer ${accessToken}` }
  })
  logStep('Google Drive answered the download', { 'answer number': response.status })
  if (!response.ok) {
    throw new Error(`Download failed: ${response.status} ${response.statusText}`)
  }
  const fileText = await response.text()
  logStep('The backup is downloaded', { 'size in KB': Math.ceil(fileText.length / 1024) })
  return fileText
}
