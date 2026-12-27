// Loads Google's sign-in script, only once it is needed: the app contacts Google
// for people who use Drive, and for nobody else (user, 2026-12-27).
// Rejects when Google can't be reached; calling it again then tries again.

const GOOGLE_SIGN_IN_SCRIPT_URL = 'https://accounts.google.com/gsi/client'

let runningLoad = null

function checkWhetherGoogleIsReady() {
  return Boolean(globalThis.google?.accounts?.oauth2)
}

export function loadGoogleSignInScript() {
  if (checkWhetherGoogleIsReady()) return Promise.resolve()
  if (runningLoad) return runningLoad
  runningLoad = new Promise((resolve, reject) => {
    const scriptElement = document.createElement('script')
    scriptElement.src = GOOGLE_SIGN_IN_SCRIPT_URL
    scriptElement.async = true
    function giveUp() {
      scriptElement.remove()
      reject(new Error('Google sign-in could not be loaded'))
    }
    scriptElement.addEventListener('load', () => (checkWhetherGoogleIsReady() ? resolve() : giveUp()))
    scriptElement.addEventListener('error', giveUp)
    document.head.appendChild(scriptElement)
  }).finally(() => { runningLoad = null })
  return runningLoad
}
