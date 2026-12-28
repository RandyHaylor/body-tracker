// Asked once a data file is open, before anything is stored: add its data to
// what is in the app, or put it in its place. Replacing warns first and
// needs "delete" typed; No goes back to the question.
//
// Signature: renderImportChoiceQuestion(rootElement, { passcodeIsDifferent }, eventCallbacks)
//   passcodeIsDifferent: the file does not open with the passcode of the app
//   eventCallbacks: { onMergeChosen(), onReplaceConfirmed(), onCancelled() }
// Returns a function that removes the question.

import { renderConfirmationOverlay } from '../confirmationOverlay/renderConfirmationOverlay.js'

const TITLE_TEXT = 'How should this file be imported?'
const DELETION_WARNING_TEXT = 'This permanently deletes all topics, entries and cycle data now in the app, and puts the data from this file in their place. They cannot be brought back.'
const PASSCODE_WARNING_TEXT = 'From then on, the app opens with the passcode of this file, not with your current one.'

export function renderImportChoiceQuestion(rootElement, { passcodeIsDifferent }, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  function warnThenReplace() {
    const warningText = [DELETION_WARNING_TEXT, passcodeIsDifferent ? PASSCODE_WARNING_TEXT : '', 'Replace everything?'].filter(Boolean).join(' ')
    const removeWarning = renderConfirmationOverlay(questionElement, { message: warningText, textToType: 'delete' }, {
      onConfirmed() {
        removeWarning()
        eventCallbacks.onReplaceConfirmed()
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

  function appendChoice(buttonText, extraClassName, noteText, handleTap) {
    const choiceElement = appendElement(contentElement, 'div', 'bt-import-choice-question-choice')
    appendElement(choiceElement, 'button', 'bt-cycle-setup-forward-button' + extraClassName, buttonText).addEventListener('click', handleTap)
    appendElement(choiceElement, 'p', 'bt-cycle-setup-help', noteText)
  }
  appendChoice('Merge with my data', '',
    'Adds what is in the file to what is in the app. Entries you deleted come back if they are in the file. Your passcode stays the same.',
    () => eventCallbacks.onMergeChosen())
  appendChoice('Replace my data', ' bt-import-choice-question-replace-button',
    'Deletes everything in the app and puts the file\u2019s data in its place.', warnThenReplace)
  const actionBar = appendElement(cardElement, 'div', 'bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-cycle-setup-not-sure-button', 'Cancel')
    .addEventListener('click', () => eventCallbacks.onCancelled())

  return function cleanupImportChoiceQuestion() {
    questionElement.remove()
  }
}
