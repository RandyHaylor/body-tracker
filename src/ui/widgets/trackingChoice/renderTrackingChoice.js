// Asks what to start tracking: a new topic, a default template or the cycle. A
// tap next to the card closes it, like Cancel.
//
// Signature: renderTrackingChoice(rootElement, eventCallbacks)
//   eventCallbacks: { onNewTopicChosen(), onDefaultTemplateChosen(), onCycleChosen(), onCancelled() }
// Returns a function that removes it.

const TITLE_TEXT = 'What do you want to track?'

export function renderTrackingChoice(rootElement, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const choiceElement = appendElement(rootElement, 'div', 'bt-period-question-wizard bt-pop-up')
  choiceElement.setAttribute('role', 'dialog')
  choiceElement.setAttribute('aria-modal', 'true')
  choiceElement.setAttribute('aria-label', TITLE_TEXT)
  choiceElement.addEventListener('click', function closeOnTapOutside(tapEvent) {
    if (tapEvent.target === choiceElement) eventCallbacks.onCancelled()
  })

  const cardElement = appendElement(choiceElement, 'div', 'bt-period-question-wizard-card bt-pop-up-card')
  const contentElement = appendElement(cardElement, 'div', 'bt-period-question-wizard-content bt-scrolling-content')
  appendElement(contentElement, 'h2', 'bt-cycle-setup-question-title', TITLE_TEXT)
  appendElement(contentElement, 'p', 'bt-cycle-setup-help', 'A topic is anything you want to log, like headaches, sleep or mood.')
  appendElement(contentElement, 'button', 'bt-cycle-setup-forward-button', 'New topic')
    .addEventListener('click', () => eventCallbacks.onNewTopicChosen())
  appendElement(contentElement, 'button', 'bt-cycle-setup-forward-button', 'Add from a default template')
    .addEventListener('click', () => eventCallbacks.onDefaultTemplateChosen())
  appendElement(contentElement, 'p', 'bt-cycle-setup-help', 'Your cycle is your periods and the symptoms that belong to them.')
  appendElement(contentElement, 'button', 'bt-cycle-setup-forward-button', 'Your cycle')
    .addEventListener('click', () => eventCallbacks.onCycleChosen())
  const actionBar = appendElement(cardElement, 'div', 'bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-cycle-setup-not-sure-button', 'Cancel')
    .addEventListener('click', () => eventCallbacks.onCancelled())

  return function removeTrackingChoice() {
    choiceElement.remove()
  }
}
