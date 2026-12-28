// Exponential-backoff retry helper used exclusively by the
// ensure-data-folder routine. Mirrors v1 retryWithBackoff:
//   - up to MAX_RETRIES retries (3) => 4 total invocations
//   - delay schedule: RETRY_DELAY_MS * 2^attempt = 1000, 2000, 4000 ms
//   - no jitter; any thrown error retries; last error rethrown.
// `sleep` is injectable for deterministic tests.

import { logProblem } from '../logging/logProblem.js'

const MAX_RETRIES = 3
const RETRY_DELAY_MS = 1000

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export async function retryGoogleDriveFetchCallWithExponentialBackoff(
  fn,
  options = {}
) {
  const maxRetries = options.maxRetries ?? MAX_RETRIES
  const delayMs = options.delayMs ?? RETRY_DELAY_MS
  const sleep = options.sleep ?? defaultSleep

  let lastError = null
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      logProblem('Asking Google Drive failed', error, { 'try': attempt + 1, 'tries again': attempt < maxRetries })
      if (attempt < maxRetries) {
        await sleep(delayMs * Math.pow(2, attempt))
      }
    }
  }
  throw lastError
}
