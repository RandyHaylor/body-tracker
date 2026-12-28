// Instead of the app, in a browser that can't do the encryption (see
// checkWhetherKeyCanBeCalculated.js). Shown before a passcode is created or asked for.
// Looks like the screen about another tab, and uses its styles.
//   onTryAgainRequested()

const TITLE_TEXT = "Body Tracker can't run in this browser"
const REASON_TEXTS = [
  'It encrypts your data on this device, and the calculation for that doesn\'t work here. Data that is already on this device was not changed.',
  'On an iPhone or iPad, Lockdown Mode is a common reason. It can also be an old browser, or too little free memory: then close other apps and tabs.'
]

export function renderEncryptionNotPossibleScreen(rootElement, { onTryAgainRequested }) {
  const ownerDocument = rootElement.ownerDocument
  const screenElement = ownerDocument.createElement('main')
  screenElement.className = 'bt-other-tab-screen bt-pop-up'
  function appendElement(tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    createdElement.textContent = textContent
    screenElement.appendChild(createdElement)
    return createdElement
  }
  appendElement('h1', 'bt-other-tab-screen-title', TITLE_TEXT)
  for (const oneText of REASON_TEXTS) appendElement('p', 'bt-other-tab-screen-note', oneText)
  const tryAgainButton = appendElement('button', 'bt-other-tab-screen-button', 'Try again')
  tryAgainButton.type = 'button'
  tryAgainButton.addEventListener('click', () => onTryAgainRequested())
  rootElement.replaceChildren(screenElement)
}
