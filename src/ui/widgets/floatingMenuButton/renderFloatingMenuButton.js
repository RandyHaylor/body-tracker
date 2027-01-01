// The round menu button floating at the bottom right: three lines while the menu
// is closed, an X while it is open. Home, the views of the cycle and the menu are
// separate screens and each draws its own; wasJustChanged makes the new one start in the former shape
// and turn into its own, as if it were the same button.
//
// Signature: renderFloatingMenuButton(rootElement, { isMenuOpen, wasJustChanged }, { onTapped() })
// Returns a function that removes it.

const OPEN_CLASS_NAME = 'bt-floating-menu-button--open'
const LINE_COUNT = 3

export function renderFloatingMenuButton(rootElement, { isMenuOpen, wasJustChanged = false }, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const menuButton = ownerDocument.createElement('button')
  menuButton.type = 'button'
  menuButton.className = 'bt-floating-menu-button'
  menuButton.classList.toggle(OPEN_CLASS_NAME, wasJustChanged ? !isMenuOpen : isMenuOpen)
  menuButton.setAttribute('aria-label', isMenuOpen ? 'Close menu' : 'Open menu')
  menuButton.setAttribute('aria-expanded', String(isMenuOpen))
  for (let lineNumber = 0; lineNumber < LINE_COUNT; lineNumber++) {
    const lineElement = ownerDocument.createElement('span')
    lineElement.className = 'bt-floating-menu-button-line'
    menuButton.appendChild(lineElement)
  }
  menuButton.addEventListener('click', () => eventCallbacks.onTapped())
  rootElement.appendChild(menuButton)

  if (wasJustChanged) {
    // Once the former shape is on screen, so that the change is animated.
    ownerDocument.defaultView.setTimeout(() => menuButton.classList.toggle(OPEN_CLASS_NAME, isMenuOpen), 30)
  }

  return function removeFloatingMenuButton() {
    menuButton.remove()
  }
}
