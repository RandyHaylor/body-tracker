// Asked before the cycle is removed: whether to clear its data as well. Either
// answer is followed by a warning about what is lost; No goes back to the question.
// Clearing the data also needs "delete" typed.
//
// Signature: renderRemoveCycleQuestion(rootElement, eventCallbacks)
//   eventCallbacks: { onRemovalConfirmed({ clearsData }), onCancelled() }
// Returns a function that removes the question.

import { renderConfirmationOverlay } from '../confirmationOverlay/renderConfirmationOverlay.js'

const TITLE_TEXT = 'Remove your cycle?'
const KEEPING_WARNING_TEXT = 'Your periods and symptoms stay stored, but you can no longer easily see them or create reports with them, unless you track your cycle again. Remove your cycle?'
const CLEARING_WARNING_TEXT = 'This permanently deletes all your periods, symptoms and cycle settings. You can no longer see them or create reports with them, and they cannot be brought back. Delete them forever?'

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

  function warnThenRemove(warningText, clearsData) {
    const removeWarning = renderConfirmationOverlay(questionElement, { message: warningText, textToType: clearsData ? 'delete' : '' }, {
      onConfirmed() {
        removeWarning()
        eventCallbacks.onRemovalConfirmed({ clearsData })
      },
      onCancelled() { removeWarning() }
    })
  }

  const questionElement = appendElement(rootElement, 'div', 'bt-period-question-wizard bt-pop-up')
  questionElement.setAttribute('role', 'dialog')
  questionElement.setAttribute('aria-modal', 'true')
  questionElement.setAttribute('aria-label', TITLE_TEXT)
  const cardElement = appendElement(questionElement, 'div', 'bt-period-question-wizard-card bt-pop-up-card')
  const contentElement = appendElement(cardElement, 'div', 'bt-period-question-wizard-content bt-scrolling-content')
  appendElement(contentElement, 'h2', 'bt-cycle-setup-question-title', TITLE_TEXT)
  appendElement(contentElement, 'p', 'bt-cycle-setup-help',
    'Do you also want to clear all data stored from it: periods, symptoms and cycle settings?')
  appendElement(contentElement, 'p', 'bt-cycle-setup-help',
    'Data you keep is there again if you track your cycle later. Cleared data cannot be brought back.')
  appendElement(contentElement, 'button', 'bt-cycle-setup-forward-button', 'Remove, keep the data')
    .addEventListener('click', () => warnThenRemove(KEEPING_WARNING_TEXT, false))
  appendElement(contentElement, 'button', 'bt-cycle-setup-forward-button bt-remove-cycle-question-clear-button', 'Remove and clear all data')
    .addEventListener('click', () => warnThenRemove(CLEARING_WARNING_TEXT, true))
  const actionBar = appendElement(cardElement, 'div', 'bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-cycle-setup-not-sure-button', 'Cancel')
    .addEventListener('click', () => eventCallbacks.onCancelled())

  return function cleanupRemoveCycleQuestion() {
    questionElement.remove()
  }
}
