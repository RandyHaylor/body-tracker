// Sends one request to Google Drive and gives back its answer (a Response). Every
// request of live device switching goes through here. Throws a GoogleDriveProblem.
//   accessToken  of the Google sign-in
//   address      after https://www.googleapis.com/, with its parameters
//   requestName  what it is for, for the log: a word of logWords.json
//   options      { method, headers, body, sleep }
// When Google is busy, it tries again after 1 and after 2 seconds, as Google asks:
// https://developers.google.com/workspace/drive/api/guides/handle-errors (2026-12-11)

import { logProblem } from '../logging/logProblem.js'
import { logStep } from '../logging/logStep.js'
import { GoogleDriveProblem } from './googleDriveProblem.js'

const LONGEST_WAIT_MILLISECONDS = 2 * 60 * 1000
const WAITS_BEFORE_TRYING_AGAIN = [1000, 2000]
const RATE_LIMIT_REASONS = ['rateLimitExceeded', 'userRateLimitExceeded']
const CODES_BY_STATUS = { 401: 'signInNeeded', 404: 'missing', 409: 'idIsUsed', 429: 'busy' }

const sleepFor = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))

// A 403 can mean a full storage, too many requests or missing permission.
async function readProblemCode(response) {
  if (CODES_BY_STATUS[response.status]) return CODES_BY_STATUS[response.status]
  if (response.status >= 500) return 'busy'
  if (response.status !== 403) return 'refused'
  const answerBody = await response.json().catch(() => null)
  const reasons = (answerBody?.error?.errors || []).map((oneError) => oneError.reason)
  if (reasons.includes('storageQuotaExceeded')) return 'storageFull'
  return reasons.some((oneReason) => RATE_LIMIT_REASONS.includes(oneReason)) ? 'busy' : 'refused'
}

async function sendOnce(accessToken, address, requestName, { method = 'GET', headers = {}, body }) {
  const abortController = new AbortController()
  const waitTimer = setTimeout(() => abortController.abort(), LONGEST_WAIT_MILLISECONDS)
  try {
    logStep('Asking Google Drive', { 'for': requestName })
    const response = await fetch('https://www.googleapis.com/' + address, {
      method, body, headers: { ...headers, Authorization: `Bearer ${accessToken}` }, cache: 'no-store', signal: abortController.signal
    })
    logStep('Google Drive answered', { 'answer number': response.status })
    return response
  } catch (requestError) {
    logProblem('Google Drive gave no answer', requestError, { 'internet': navigator.onLine })
    throw new GoogleDriveProblem('noConnection')
  } finally {
    clearTimeout(waitTimer)
  }
}

export async function sendGoogleDriveRequest(accessToken, address, requestName, { sleep = sleepFor, ...requestOptions } = {}) {
  for (const waitMilliseconds of [...WAITS_BEFORE_TRYING_AGAIN, null]) {
    const response = await sendOnce(accessToken, address, requestName, requestOptions)
    if (response.ok) return response
    const problemCode = await readProblemCode(response)
    if (problemCode !== 'busy' || waitMilliseconds === null) throw new GoogleDriveProblem(problemCode)
    await sleep(waitMilliseconds)
  }
}
