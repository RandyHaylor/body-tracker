// Puts into the log what nothing else notices: errors that nobody caught, promises
// that failed without anyone looking, and files that do not load. Loaded by
// index.html before the app, so that it also sees the app fail to start.

import { logProblem } from './logProblem.js'
import { logStep } from './logStep.js'

function readAddress(fileElement) {
  try {
    return new URL(fileElement.src || fileElement.href, location.href)
  } catch {
    return null
  }
}

function recordFileThatDidNotLoad(fileElement) {
  const fileAddress = readAddress(fileElement)
  if (fileAddress && fileAddress.origin !== location.origin) logStep('A file from another website could not be loaded', { 'internet': navigator.onLine })
  else logStep('A file of the app could not be loaded', { 'internet': navigator.onLine })
}

function recordError(errorEvent) {
  // For a file, the browser says only that it did not load.
  if (!('error' in errorEvent)) recordFileThatDidNotLoad(errorEvent.target)
  // Browsers hide what goes wrong in code of another website.
  else if (!errorEvent.error) logStep('Something went wrong outside the code of the app')
  else logProblem('Something went wrong that the app did not expect', errorEvent.error)
}

export function recordUncaughtProblems() {
  // Files that do not load are only seen on the way down to them.
  window.addEventListener('error', recordError, true)
  window.addEventListener('unhandledrejection', (rejectionEvent) => {
    logProblem('Something failed that the app did not expect', rejectionEvent.reason)
  })
}

recordUncaughtProblems()
