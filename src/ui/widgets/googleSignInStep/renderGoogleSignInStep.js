// Signs in with Google: loads Google's script if needed, then asks right away.
// A button appears only if that did not work: the browser blocked the window,
// it was closed, or Google can't be reached.
//
// Signature: renderGoogleSignInStep(rootElement, { requestSignIn }, eventCallbacks)
//   requestSignIn: () => Promise of whether the user signed in; rejects with
//                  popupIsBlocked when the browser blocked the window
//   eventCallbacks: { onStatusChanged(statusText), onSignedIn() }
// Returns a function that removes it. After that nothing opens any more.

import { loadGoogleSignInScript } from '../../../auth/loadGoogleSignInScript.js'
import { logProblem } from '../../../logging/logProblem.js'

const CONNECTING_TEXT = 'Authenticating with Google Drive...'
const BLOCKED_TEXT = 'Tap the button to open Google’s sign-in window.'
const NOT_SIGNED_IN_TEXT = 'You are not signed in to Google.'
const NOT_REACHED_TEXT = 'Google can’t be reached. Check your connection.'
const SIGN_IN_BUTTON_TEXT = 'Sign in with Google'
const TRY_AGAIN_BUTTON_TEXT = 'Try again'

export function renderGoogleSignInStep(rootElement, { requestSignIn }, eventCallbacks) {
  const stepElement = rootElement.ownerDocument.createElement('div')
  stepElement.className = 'bt-google-sign-in-step'
  rootElement.appendChild(stepElement)
  let isRemoved = false

  function offerButton(statusText, buttonText) {
    eventCallbacks.onStatusChanged(statusText)
    const buttonElement = rootElement.ownerDocument.createElement('button')
    buttonElement.type = 'button'
    buttonElement.className = 'bt-google-sign-in-step-button'
    buttonElement.textContent = buttonText
    buttonElement.addEventListener('click', startSignIn)
    stepElement.replaceChildren(buttonElement)
  }

  async function startSignIn() {
    stepElement.replaceChildren()
    eventCallbacks.onStatusChanged(CONNECTING_TEXT)
    try {
      await loadGoogleSignInScript()
    } catch (loadError) {
      if (!isRemoved) offerButton(NOT_REACHED_TEXT, TRY_AGAIN_BUTTON_TEXT)
      return
    }
    if (isRemoved) return
    let userIsSignedIn = false
    let popupIsBlocked = false
    try {
      userIsSignedIn = await requestSignIn()
    } catch (signInError) {
      logProblem('Signing in to Google failed', signInError)
      popupIsBlocked = Boolean(signInError.popupIsBlocked)
    }
    if (isRemoved) return
    if (userIsSignedIn) eventCallbacks.onSignedIn()
    else offerButton(popupIsBlocked ? BLOCKED_TEXT : NOT_SIGNED_IN_TEXT, SIGN_IN_BUTTON_TEXT)
  }
  startSignIn()

  return function removeGoogleSignInStep() {
    isRemoved = true
    stepElement.remove()
  }
}
