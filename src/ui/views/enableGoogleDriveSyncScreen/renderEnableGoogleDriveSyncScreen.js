// Turns on Google Drive sync: first what live device switching is, then the
// sign-in, which always asks for the account. What happens after that is decided
// by the caller, whose questions open over this screen.
//
// Signature: renderEnableGoogleDriveSyncScreen(rootElement, applicationState, eventCallbacks)
//   eventCallbacks: { onSignedIn({ showStatus }), onCancelled() }
//     showStatus: 'checking' | 'saving' | 'syncIsOn' | 'failed' (offers to try
//     again, which calls onSignedIn once more)
// Returns a cleanup function.

import { signOutOfGoogleDriveSession } from '../../../auth/signOutOfGoogleDriveSession.js'
import { signInWithGoogleForEnablingDriveSyncContext } from '../../../auth/signInWithGoogleForEnablingDriveSyncContext.js'
import { renderGoogleSignInStep } from '../../widgets/googleSignInStep/renderGoogleSignInStep.js'

const TITLE_TEXT = 'Live device switching'
// The user's reviewed text (2026-12-27).
const EXPLANATION_TEXT = 'You can use your data on several devices, one after the other. Before you switch, make sure that Home shows the sync as complete. Using two devices at the same time is not what this is made for. It can cause merge conflicts and confusion.'
const CONNECTING_TEXT = 'Authenticating with Google Drive...'
const STATUS_TEXTS = {
  checking: 'Looking for your data on Google Drive...',
  saving: 'Saving your data to Google Drive...',
  syncIsOn: 'CONGRATS! Your encrypted data is automatically being backed up to your personal google drive.',
  failed: 'Failed to enable sync'
}

export function renderEnableGoogleDriveSyncScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  rootElement.replaceChildren()
  let isClosed = false
  let removeSignInStep = null

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const contentElement = appendElement(rootElement, 'div', 'bt-enable-google-drive-sync-screen-content bt-scrolling-content')
  appendElement(contentElement, 'h2', 'bt-enable-google-drive-sync-screen-title', TITLE_TEXT)
  appendElement(contentElement, 'p', 'bt-enable-google-drive-sync-screen-explanation', EXPLANATION_TEXT)
  const actionBar = appendElement(rootElement, 'div', 'bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-enable-google-drive-sync-screen-back-button bt-themed-back-button', 'Back')
    .addEventListener('click', () => eventCallbacks.onCancelled())
  const continueButton = appendElement(actionBar, 'button', 'bt-drive-screen-main-button bt-cycle-setup-forward-button', 'Continue')

  function startSignIn() {
    continueButton.remove()
    contentElement.replaceChildren()
    const statusElement = appendElement(contentElement, 'div', 'bt-enable-google-drive-sync-screen-status-window', CONNECTING_TEXT)
    statusElement.setAttribute('role', 'status')
    const signInElement = appendElement(contentElement, 'div', '')
    const tryAgainButton = appendElement(actionBar, 'button', 'bt-drive-screen-main-button bt-cycle-setup-forward-button', 'Try Again')
    tryAgainButton.hidden = true

    function showStatus(statusName) {
      if (isClosed) return
      statusElement.textContent = STATUS_TEXTS[statusName]
      tryAgainButton.hidden = statusName !== 'failed'
    }
    function reportSignedIn() {
      showStatus('checking')
      eventCallbacks.onSignedIn({ showStatus })
    }
    tryAgainButton.addEventListener('click', reportSignedIn)

    signOutOfGoogleDriveSession().then(function askForAccount() {
      if (isClosed) return
      removeSignInStep = renderGoogleSignInStep(signInElement, { requestSignIn: signInWithGoogleForEnablingDriveSyncContext }, {
        onStatusChanged(statusText) { statusElement.textContent = statusText },
        onSignedIn: reportSignedIn
      })
    })
  }
  continueButton.addEventListener('click', startSignIn)

  return function cleanupEnableGoogleDriveSyncScreen() {
    isClosed = true
    removeSignInStep?.()
    rootElement.replaceChildren()
  }
}
