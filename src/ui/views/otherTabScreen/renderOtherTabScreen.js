// Instead of the app, while another tab is in use, or in a browser that can not
// keep tabs apart. The texts are in src/oneTab/oneTabTexts.json.
//   placeWasLost:     this tab was in use until another one took over
//   changeWasRefused: its last change came too late to be stored
//   isWaiting:        "Use it here" was tapped, or this tab is just being locked

import oneTabTexts from '../../../oneTab/oneTabTexts.json' with { type: 'json' }

export function renderOtherTabScreen(rootElement, { browserHasLocks = true, placeWasLost, changeWasRefused, isWaiting }, eventCallbacks = {}) {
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

  if (browserHasLocks) {
    if (placeWasLost) appendElement('p', 'bt-other-tab-screen-note', oneTabTexts.thisTabWasLocked)
    if (changeWasRefused) appendElement('p', 'bt-other-tab-screen-problem', oneTabTexts.lastChangeWasNotSaved)
    appendElement('h1', 'bt-other-tab-screen-title', oneTabTexts.alreadyOpen)
    const useHereButton = appendElement('button', 'bt-other-tab-screen-button', oneTabTexts.useItHere)
    useHereButton.type = 'button'
    useHereButton.disabled = Boolean(isWaiting)
    useHereButton.addEventListener('click', () => eventCallbacks.onUseHereRequested())
    const hintText = isWaiting && !placeWasLost ? oneTabTexts.waitingForOtherTab : oneTabTexts.whatHappensToOtherTab
    appendElement('p', 'bt-other-tab-screen-note', hintText).setAttribute('role', 'status')
  } else appendElement('h1', 'bt-other-tab-screen-title', oneTabTexts.browserIsTooOld)

  rootElement.replaceChildren(screenElement)
}
