// Generic "Refresh App" overlay. Mirrors v1 RefreshAppOverlay.vue: a modal
// dialog with a message and two buttons -- "Refresh App" requests a reload
// (the host typically calls window.location.reload), "Cancel" dismisses.
// Backdrop click also dismisses; clicking inside the dialog does not.

export function renderRefreshAppOverlay(rootElement, overlayOptions, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const optionsToUse = overlayOptions || {}
  const callbacksToUse = eventCallbacks || {}
  const messageText = optionsToUse.message || ''

  const overlayContainer = ownerDocument.createElement('div')
  overlayContainer.className = 'bt-refresh-app-overlay-root bt-pop-up'

  const backdropElement = ownerDocument.createElement('div')
  backdropElement.className = 'bt-refresh-app-overlay-backdrop'
  overlayContainer.appendChild(backdropElement)

  const dialogElement = ownerDocument.createElement('div')
  dialogElement.className = 'bt-refresh-app-overlay-dialog bt-pop-up-card'
  overlayContainer.appendChild(dialogElement)

  const messageElement = ownerDocument.createElement('p')
  messageElement.className = 'bt-refresh-app-overlay-message bt-scrolling-content'
  messageElement.textContent = messageText
  dialogElement.appendChild(messageElement)

  const buttonGroupElement = ownerDocument.createElement('div')
  buttonGroupElement.className = 'bt-refresh-app-overlay-button-group bt-fixed-bottom-action-bar'
  dialogElement.appendChild(buttonGroupElement)

  const refreshButtonElement = ownerDocument.createElement('button')
  refreshButtonElement.type = 'button'
  refreshButtonElement.className = 'bt-refresh-app-overlay-refresh-button'
  refreshButtonElement.textContent = 'Refresh App'
  buttonGroupElement.appendChild(refreshButtonElement)

  const cancelButtonElement = ownerDocument.createElement('button')
  cancelButtonElement.type = 'button'
  cancelButtonElement.className = 'bt-refresh-app-overlay-cancel-button'
  cancelButtonElement.textContent = 'Cancel'
  buttonGroupElement.appendChild(cancelButtonElement)

  function handleRefreshClick() {
    if (typeof callbacksToUse.onReloadRequested === 'function') callbacksToUse.onReloadRequested()
  }
  function handleCancelClick() {
    if (typeof callbacksToUse.onDismissed === 'function') callbacksToUse.onDismissed()
  }
  function handleBackdropClick() {
    if (typeof callbacksToUse.onDismissed === 'function') callbacksToUse.onDismissed()
  }
  function handleDialogClick(domEvent) {
    domEvent.stopPropagation()
  }
  refreshButtonElement.addEventListener('click', handleRefreshClick)
  cancelButtonElement.addEventListener('click', handleCancelClick)
  backdropElement.addEventListener('click', handleBackdropClick)
  dialogElement.addEventListener('click', handleDialogClick)

  rootElement.appendChild(overlayContainer)

  return function cleanupRefreshAppOverlay() {
    refreshButtonElement.removeEventListener('click', handleRefreshClick)
    cancelButtonElement.removeEventListener('click', handleCancelClick)
    backdropElement.removeEventListener('click', handleBackdropClick)
    dialogElement.removeEventListener('click', handleDialogClick)
    if (overlayContainer.parentNode === rootElement) {
      rootElement.removeChild(overlayContainer)
    }
  }
}
