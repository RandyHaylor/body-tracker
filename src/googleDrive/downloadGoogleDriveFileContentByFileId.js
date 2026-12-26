// Single GET to drive/v3/files/{fileId}?alt=media. Mirrors v1
// downloadGoogleDriveFile (lines 517-533). Returns the response body
// as text. Not retried.

const GOOGLE_DRIVE_API_BASE_URL = 'https://www.googleapis.com/drive/v3/files'

export async function downloadGoogleDriveFileContentByFileId(accessToken, fileId) {
  const requestUrl = `${GOOGLE_DRIVE_API_BASE_URL}/${fileId}?alt=media`
  const response = await fetch(requestUrl, {
    headers: { Authorization: `Bearer ${accessToken}` }
  })
  if (!response.ok) {
    throw new Error(`Download failed: ${response.status} ${response.statusText}`)
  }
  return await response.text()
}
