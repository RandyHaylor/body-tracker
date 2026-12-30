// The button with the name of the open view. It opens a list of all views above it.
//
// Signature: renderViewMenu(parentElement, { viewNames, shownViewName }, { onViewPicked(viewName) })
// Returns a cleanup function.

export function renderViewMenu(parentElement, { viewNames, shownViewName }, { onViewPicked }) {
  const ownerDocument = parentElement.ownerDocument
  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }
  const menuElement = appendElement(parentElement, 'div', 'bt-view-menu')
  const openButton = appendElement(menuElement, 'button', 'bt-view-menu-button')
  appendElement(openButton, 'span', '', shownViewName)
  openButton.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 12 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6L6 2.5 9.5 6M2.5 10L6 13.5 9.5 10"/></svg>')
  openButton.setAttribute('aria-haspopup', 'menu')
  openButton.setAttribute('aria-expanded', 'false')
  openButton.setAttribute('aria-label', 'View: ' + shownViewName)
  let listElement = null

  function closeList() {
    if (listElement) listElement.remove()
    listElement = null
    openButton.setAttribute('aria-expanded', 'false')
  }
  function openList() {
    listElement = appendElement(menuElement, 'div', 'bt-view-menu-list')
    listElement.setAttribute('role', 'menu')
    for (const viewName of viewNames) {
      const viewButton = appendElement(listElement, 'button', 'bt-view-menu-item', viewName)
      viewButton.setAttribute('role', 'menuitemradio')
      viewButton.setAttribute('aria-checked', String(viewName === shownViewName))
      viewButton.addEventListener('click', function pickView() {
        closeList()
        if (viewName !== shownViewName) onViewPicked(viewName)
      })
    }
    openButton.setAttribute('aria-expanded', 'true')
  }
  function closeOnTapOutside(tapEvent) {
    if (listElement && !menuElement.contains(tapEvent.target)) closeList()
  }
  openButton.addEventListener('click', () => (listElement ? closeList() : openList()))
  ownerDocument.addEventListener('click', closeOnTapOutside)
  return function cleanupViewMenu() {
    ownerDocument.removeEventListener('click', closeOnTapOutside)
    menuElement.remove()
  }
}
