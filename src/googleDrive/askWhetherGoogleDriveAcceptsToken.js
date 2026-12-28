// Asks Drive for as little as possible, only to learn whether the access token
// still works. Never throws. Returns:
//   'accepted'
//   'refused'  expired, or access was taken back in the Google account (401)
//   'unknown'  no internet, no answer in time, or a problem at Google

import { logProblem } from '../logging/logProblem.js'
import { logStep } from '../logging/logStep.js'

const SMALLEST_REQUEST_URL = 'https://www.googleapis.com/drive/v3/files?pageSize=1&fields=files(id)'
const LONGEST_WAIT_MILLISECONDS = 10000

export async function askWhetherGoogleDriveAcceptsToken(accessToken) {
  const abortController = new AbortController()
  const waitTimer = setTimeout(() => abortController.abort(), LONGEST_WAIT_MILLISECONDS)
  try {
    const response = await fetch(SMALLEST_REQUEST_URL, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
      signal: abortController.signal
    })
    if (response.ok) return 'accepted'
    logStep('Google Drive did not accept it', { 'answer number': response.status })
    return response.status === 401 ? 'refused' : 'unknown'
  } catch (requestError) {
    logProblem('Google Drive could not be asked', requestError, { 'internet': navigator.onLine })
    return 'unknown'
  } finally {
    clearTimeout(waitTimer)
  }
}
