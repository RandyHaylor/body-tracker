// Idempotent ensure-or-create of the `body-tracker-user-data` folder.
// Wrapped in retryGoogleDriveFetchCallWithExponentialBackoff (the only
// call site that retries — see docs/drive-sync/retry-policy.md).
import { retryGoogleDriveFetchCallWithExponentialBackoff } from './retryGoogleDriveFetchCallWithExponentialBackoff.js'
import { logStep } from '../logging/logStep.js'

const GOOGLE_DRIVE_API_BASE_URL = 'https://www.googleapis.com/drive/v3/files'
const FOLDER_NAME = 'body-tracker-user-data'
const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder'

export async function ensureBodyTrackerUserDataFolderExistsOnGoogleDrive(
  accessToken,
  options = {}
) {
  return retryGoogleDriveFetchCallWithExponentialBackoff(async () => {
    const searchParams = new URLSearchParams()
    searchParams.append(
      'q',
      `name='${FOLDER_NAME}' and mimeType='${FOLDER_MIME_TYPE}' and trashed=false`
    )
    searchParams.append('fields', 'files(id, name)')

    logStep('Looking for the backup folder on Google Drive')
    const searchUrl = `${GOOGLE_DRIVE_API_BASE_URL}?${searchParams.toString()}`
    const searchResponse = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${accessToken}` }
    })

    logStep('Google Drive answered about the folder', { 'answer number': searchResponse.status })
    if (!searchResponse.ok) {
      throw new Error(
        `Folder search failed: ${searchResponse.status} ${searchResponse.statusText}`
      )
    }

    const searchResult = await searchResponse.json()
    if (searchResult.files && searchResult.files.length > 0) {
      logStep('The backup folder is there')
      return searchResult.files[0].id
    }

    logStep('There is no backup folder yet: creating it')
    const createResponse = await fetch(GOOGLE_DRIVE_API_BASE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: FOLDER_NAME,
        mimeType: FOLDER_MIME_TYPE
      })
    })

    logStep('Google Drive answered about the new folder', { 'answer number': createResponse.status })
    if (!createResponse.ok) {
      throw new Error(
        `Folder creation failed: ${createResponse.status} ${createResponse.statusText}`
      )
    }

    const createResult = await createResponse.json()
    return createResult.id
  }, options)
}
