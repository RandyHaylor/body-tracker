// "A new version is available": Update or Not now. Looks like the Refresh App
// overlay and uses its styles.
//   eventCallbacks: { onUpdateRequested(): Promise<boolean>, whether it worked,
//                     onDeclined() }
// Returns a function that removes it.

const QUESTION_TEXT = 'A new version of Body Tracker is available. Do you want to update? The app will restart. Your data stays on this device.'
const UPDATING_TEXT = 'Updating…'
const UPDATE_FAILED_TEXT = 'The update did not work. You still have the version you had.'

export function renderAppUpdateQuestion(rootElement, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const overlayElement = appendElement(rootElement, 'div', 'bt-refresh-app-overlay-root bt-pop-up')
  appendElement(overlayElement, 'div', 'bt-refresh-app-overlay-backdrop')
  const dialogElement = appendElement(overlayElement, 'div', 'bt-refresh-app-overlay-dialog bt-pop-up-card')
  dialogElement.setAttribute('role', 'dialog')
  const messageElement = appendElement(dialogElement, 'p', 'bt-refresh-app-overlay-message bt-scrolling-content', QUESTION_TEXT)
  messageElement.setAttribute('role', 'status')
  const buttonGroupElement = appendElement(dialogElement, 'div', 'bt-refresh-app-overlay-button-group bt-fixed-bottom-action-bar')
  const updateButton = appendElement(buttonGroupElement, 'button', 'bt-refresh-app-overlay-refresh-button', 'Update')
  const declineButton = appendElement(buttonGroupElement, 'button', 'bt-refresh-app-overlay-cancel-button', 'Not now')

  updateButton.addEventListener('click', async function updateApp() {
    // Hidden, not removed: the window keeps its size.
    buttonGroupElement.style.visibility = 'hidden'
    messageElement.textContent = UPDATING_TEXT
    if (await eventCallbacks.onUpdateRequested()) return
    messageElement.textContent = UPDATE_FAILED_TEXT
    buttonGroupElement.style.visibility = ''
  })
  declineButton.addEventListener('click', () => eventCallbacks.onDeclined())

  return function removeAppUpdateQuestion() {
    overlayElement.remove()
  }
}
