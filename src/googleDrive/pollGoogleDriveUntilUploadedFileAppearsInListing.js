// Post-upload verification poll. Mirrors v1
// uploadLocalEncryptedUserDataToGoogleDriveFromIndexDB lines 437-451:
// fixed-interval (NOT exponential) — 500ms × 10 attempts.
// `listFiles` returns the array of files; injected for testability.

const DEFAULT_MAX_ATTEMPTS = 10
const DEFAULT_DELAY_MS = 500
const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export async function pollGoogleDriveUntilUploadedFileAppearsInListing(
  fileName,
  { listFiles, sleep = defaultSleep, maxAttempts = DEFAULT_MAX_ATTEMPTS, delayMs = DEFAULT_DELAY_MS } = {}
) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const fileList = await listFiles()
    if (fileList.some((f) => f.name === fileName)) {
      return fileName
    }
    if (attempt < maxAttempts) {
      await sleep(delayMs)
    }
  }
  throw new Error(
    `Failed to verify uploaded file "${fileName}" in Google Drive file list after ${maxAttempts} attempts`
  )
}
