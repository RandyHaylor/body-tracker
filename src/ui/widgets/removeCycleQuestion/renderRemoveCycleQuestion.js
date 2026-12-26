// Asked before the cycle is removed: whether to clear its data as well.
//
// Signature: renderRemoveCycleQuestion(rootElement, eventCallbacks)
//   eventCallbacks: { onRemovalConfirmed({ clearsData }), onCancelled() }
// Returns a function that removes the question.

const TITLE_TEXT = 'Remove your cycle?'

export function renderRemoveCycleQuestion(rootElement, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const questionElement = appendElement(rootElement, 'div', 'bt-period-question-wizard')
  questionElement.setAttribute('role', 'dialog')
  questionElement.setAttribute('aria-modal', 'true')
  questionElement.setAttribute('aria-label', TITLE_TEXT)
  const cardElement = appendElement(questionElement, 'div', 'bt-period-question-wizard-card')
  appendElement(cardElement, 'h2', 'bt-cycle-setup-question-title', TITLE_TEXT)
  appendElement(cardElement, 'p', 'bt-cycle-setup-help',
    'Do you also want to clear all data stored from it: periods, symptoms and cycle settings?')
  appendElement(cardElement, 'p', 'bt-cycle-setup-help',
    'Data you keep is there again if you track your cycle later. Cleared data cannot be brought back.')
  appendElement(cardElement, 'button', 'bt-cycle-setup-forward-button', 'Remove, keep the data')
    .addEventListener('click', () => eventCallbacks.onRemovalConfirmed({ clearsData: false }))
  appendElement(cardElement, 'button', 'bt-cycle-setup-forward-button bt-remove-cycle-question-clear-button', 'Remove and clear all data')
    .addEventListener('click', () => eventCallbacks.onRemovalConfirmed({ clearsData: true }))
  appendElement(cardElement, 'button', 'bt-cycle-setup-not-sure-button', 'Cancel')
    .addEventListener('click', () => eventCallbacks.onCancelled())

  return function cleanupRemoveCycleQuestion() {
    questionElement.remove()
  }
}
