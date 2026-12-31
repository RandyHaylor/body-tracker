// Signs in to Google again, over the screen it was asked for on. Google's window
// opens right away. What is seen here is only for when that does not work: then
// it says why, with a button to try again. Looks like the confirmation overlay.
//
// Signature: renderSignInAgainOverlay(rootElement, { requestSignIn }, { onSignedIn, onCancelled })
//   requestSignIn: see renderGoogleSignInStep.js
// Closes itself.

import { renderGoogleSignInStep } from '../googleSignInStep/renderGoogleSignInStep.js'

const CANCEL_BUTTON_TEXT = 'Cancel'

export function renderSignInAgainOverlay(rootElement, { requestSignIn }, { onSignedIn, onCancelled }) {
  function appendElement(parentElement, tagName, className) {
    const createdElement = rootElement.ownerDocument.createElement(tagName)
    createdElement.className = className
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const overlayElement = appendElement(rootElement, 'div', 'bt-confirmation-overlay-root bt-pop-up')
  overlayElement.setAttribute('role', 'dialog')
  overlayElement.setAttribute('aria-modal', 'true')
  appendElement(overlayElement, 'div', 'bt-confirmation-overlay-backdrop')
  const contentElement = appendElement(overlayElement, 'div', 'bt-confirmation-overlay-content bt-pop-up-card')
  const statusElement = appendElement(contentElement, 'p', 'bt-confirmation-overlay-message bt-scrolling-content')
  statusElement.setAttribute('role', 'status')

  const removeSignInStep = renderGoogleSignInStep(contentElement, { requestSignIn }, {
    onStatusChanged(statusText) { statusElement.textContent = statusText },
    onSignedIn() {
      removeOverlay()
      onSignedIn()
    }
  })

  const buttonRowElement = appendElement(contentElement, 'div', 'bt-confirmation-overlay-button-row bt-fixed-bottom-action-bar')
  const cancelButton = appendElement(buttonRowElement, 'button', 'bt-confirmation-overlay-no-button')
  cancelButton.type = 'button'
  cancelButton.textContent = CANCEL_BUTTON_TEXT
  cancelButton.addEventListener('click', function cancelSignIn() {
    removeOverlay()
    onCancelled()
  })

  function removeOverlay() {
    removeSignInStep()
    overlayElement.remove()
  }
}
