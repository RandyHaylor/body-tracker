// Generic full-screen Yes/No confirmation overlay. Mirrors v1's
// ConfirmationOverlay.vue: a 92%-opaque backdrop, centered message, and two
// pill buttons. The Yes button uses destructive red by default; pass
// `positive: true` to switch it to the accent color.

export function renderConfirmationOverlay(rootElement, overlayOptions, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const optionsToUse = overlayOptions || {}
  const callbacksToUse = eventCallbacks || {}
  const messageText = optionsToUse.message || ''
  const isPositive = Boolean(optionsToUse.positive)

  const overlayRoot = ownerDocument.createElement('div')
  overlayRoot.className = 'bt-confirmation-overlay-root'

  const backdropElement = ownerDocument.createElement('div')
  backdropElement.className = 'bt-confirmation-overlay-backdrop'
  overlayRoot.appendChild(backdropElement)

  const contentElement = ownerDocument.createElement('div')
  contentElement.className = 'bt-confirmation-overlay-content'
  overlayRoot.appendChild(contentElement)

  const messageElement = ownerDocument.createElement('p')
  messageElement.className = 'bt-confirmation-overlay-message'
  messageElement.textContent = messageText
  contentElement.appendChild(messageElement)

  const buttonRowElement = ownerDocument.createElement('div')
  buttonRowElement.className = 'bt-confirmation-overlay-button-row'
  contentElement.appendChild(buttonRowElement)

  const noButtonElement = ownerDocument.createElement('button')
  noButtonElement.type = 'button'
  noButtonElement.className = 'bt-confirmation-overlay-no-button'
  noButtonElement.textContent = 'No'
  buttonRowElement.appendChild(noButtonElement)

  const yesButtonElement = ownerDocument.createElement('button')
  yesButtonElement.type = 'button'
  yesButtonElement.className =
    'bt-confirmation-overlay-yes-button ' +
    (isPositive
      ? 'bt-confirmation-overlay-yes-button--positive'
      : 'bt-confirmation-overlay-yes-button--destructive')
  yesButtonElement.textContent = 'Yes'
  buttonRowElement.appendChild(yesButtonElement)

  function handleYesClick() {
    if (typeof callbacksToUse.onConfirmed === 'function') callbacksToUse.onConfirmed()
  }
  function handleNoClick() {
    if (typeof callbacksToUse.onCancelled === 'function') callbacksToUse.onCancelled()
  }
  yesButtonElement.addEventListener('click', handleYesClick)
  noButtonElement.addEventListener('click', handleNoClick)

  rootElement.appendChild(overlayRoot)

  return function cleanupConfirmationOverlay() {
    yesButtonElement.removeEventListener('click', handleYesClick)
    noButtonElement.removeEventListener('click', handleNoClick)
    if (overlayRoot.parentNode === rootElement) {
      rootElement.removeChild(overlayRoot)
    }
  }
}
