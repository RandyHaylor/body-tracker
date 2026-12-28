// Panel behind a source number: how the app got to what it shows, and the
// medical sources. Works offline; only "Open website" goes online, and that
// website is not told where the visit comes from.
//
// Signature: renderSourcePanel(rootElement, policyExplanation, eventCallbacks)
//   policyExplanation: { text, sources } (see readPolicyExplanationById)
//   eventCallbacks:    { onClosed() }

export function renderSourcePanel(rootElement, policyExplanation, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const panelElement = appendElement(rootElement, 'div', 'bt-source-panel bt-pop-up')
  const cardElement = appendElement(panelElement, 'div', 'bt-source-panel-card bt-pop-up-card')
  const contentElement = appendElement(cardElement, 'div', 'bt-source-panel-content bt-scrolling-content')
  cardElement.setAttribute('role', 'dialog')
  cardElement.setAttribute('aria-modal', 'true')
  cardElement.setAttribute('aria-label', 'Where this comes from')

  function closePanel() {
    panelElement.remove()
    eventCallbacks.onClosed()
  }

  appendElement(contentElement, 'h3', 'bt-source-panel-title', 'Where this comes from')
  appendElement(contentElement, 'p', 'bt-source-panel-text', policyExplanation.text)
  for (const { title, organization, url, quote } of policyExplanation.sources) {
    const sourceElement = appendElement(contentElement, 'section', 'bt-source-panel-source')
    appendElement(sourceElement, 'p', 'bt-source-panel-source-title', title)
    appendElement(sourceElement, 'p', 'bt-source-panel-detail', organization)
    appendElement(sourceElement, 'blockquote', 'bt-source-panel-quote', '“' + quote + '”')
    const websiteLink = appendElement(sourceElement, 'a', 'bt-source-panel-link', 'Open website')
    websiteLink.href = url
    websiteLink.target = '_blank'
    websiteLink.rel = 'noopener noreferrer'
    appendElement(sourceElement, 'p', 'bt-source-panel-detail',
      'Opens ' + new URL(url).hostname + ' in your browser. That website will see your visit.')
  }
  const actionBar = appendElement(cardElement, 'div', 'bt-fixed-bottom-action-bar')
  const closeButton = appendElement(actionBar, 'button', 'bt-source-panel-close-button', 'Close')
  closeButton.type = 'button'
  closeButton.addEventListener('click', closePanel)

  panelElement.addEventListener('click', (clickEvent) => {
    if (clickEvent.target === panelElement) closePanel()
  })
  panelElement.addEventListener('keydown', (keyEvent) => {
    if (keyEvent.key === 'Escape') closePanel()
  })
  closeButton.focus({ preventScroll: true })
}
