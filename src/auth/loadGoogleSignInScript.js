// Loads Google's sign-in script, only once it is needed: the app contacts Google
// for people who use Drive, and for nobody else (user, 2026-12-27).
// Rejects when Google can't be reached; calling it again then tries again.

import { logStep } from '../logging/logStep.js'

const GOOGLE_SIGN_IN_SCRIPT_URL = 'https://accounts.google.com/gsi/client'

let runningLoad = null

function checkWhetherGoogleIsReady() {
  return Boolean(globalThis.google?.accounts?.oauth2)
}

export function loadGoogleSignInScript() {
  if (checkWhetherGoogleIsReady()) return Promise.resolve()
  if (runningLoad) return runningLoad
  logStep('Loading Google’s sign-in')
  runningLoad = new Promise((resolve, reject) => {
    const scriptElement = document.createElement('script')
    scriptElement.src = GOOGLE_SIGN_IN_SCRIPT_URL
    scriptElement.async = true
    function giveUp() {
      logStep('Google’s sign-in could not be loaded', { 'internet': navigator.onLine })
      scriptElement.remove()
      reject(new Error('Google sign-in could not be loaded'))
    }
    scriptElement.addEventListener('load', function finishLoading() {
      if (!checkWhetherGoogleIsReady()) {
        giveUp()
        return
      }
      logStep('Google’s sign-in is loaded')
      resolve()
    })
    scriptElement.addEventListener('error', giveUp)
    document.head.appendChild(scriptElement)
  }).finally(() => { runningLoad = null })
  return runningLoad
}
