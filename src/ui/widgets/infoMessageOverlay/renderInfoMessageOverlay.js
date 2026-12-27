// A full-screen message with a title and a Close button. Mirrors v1's
// InfoMessageOverlay.vue. Line breaks in the message are kept.
//
// Signature: renderInfoMessageOverlay(rootElement, { title, message })
// Closes itself. Returns a cleanup function.

export function renderInfoMessageOverlay(rootElement, { title, message }) {
  const ownerDocument = rootElement.ownerDocument

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const overlayElement = appendElement(rootElement, 'div', 'bt-info-message-overlay')
  overlayElement.setAttribute('role', 'dialog')
  overlayElement.setAttribute('aria-modal', 'true')
  overlayElement.setAttribute('aria-label', title)
  const contentElement = appendElement(overlayElement, 'div', 'bt-info-message-overlay-content')
  appendElement(contentElement, 'h2', 'bt-info-message-overlay-title', title)
  appendElement(contentElement, 'div', 'bt-info-message-overlay-message', message)
  const closeButton = appendElement(overlayElement, 'button', 'bt-info-message-overlay-close-button bt-themed-back-button', 'Close')
  closeButton.type = 'button'

  function removeOverlay() { overlayElement.remove() }
  closeButton.addEventListener('click', removeOverlay)
  return removeOverlay
}
