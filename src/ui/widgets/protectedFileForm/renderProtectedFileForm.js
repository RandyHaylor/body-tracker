// The last part of every form that makes a password-protected file: what kind of
// file, a password typed twice, and the button. The password may not be the app
// passcode, so sharing a file never gives away the key to everything else.
//
// Signature: renderProtectedFileForm(parentElement, formOptions, eventCallbacks)
//   formOptions:    { titleText, choices: [{ choiceName, label, helpText }],
//                     actionBar (the button goes there, so it is always visible),
//                     firstChoiceName, buttonText, passwordPlaceholder, createdText }
//   eventCallbacks: { findProblem(): text for the user or null,
//                     createFile(choiceName, password): Promise of the file,
//                     onFileReady(file), checkWhetherIsAppPasscode(password) }
// Returns a cleanup function.

import { describeFilePasswordProblem } from '../../../report/describeFilePasswordProblem.js'
import { renderSecureKeyboardForFields } from '../../../secureInput/renderSecureKeyboardForFields.js'
import { renderSecureMaskedPasswordField } from '../../../secureInput/renderSecureMaskedPasswordField.js'
import { logProblem } from '../../../logging/logProblem.js'
import { logStep } from '../../../logging/logStep.js'

export function renderProtectedFileForm(parentElement, formOptions, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  let chosenName = formOptions.firstChoiceName
  let isCreating = false

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }
  const findHelpText = () => formOptions.choices.find((oneChoice) => oneChoice.choiceName === chosenName).helpText

  const cardElement = appendElement(parentElement, 'div', 'bt-cycle-overview-card')
  appendElement(cardElement, 'h3', 'bt-cycle-overview-panel-label', formOptions.titleText)
  const choiceRow = appendElement(cardElement, 'div', 'bt-cycle-symptom-entry-choice-row')
  const helpElement = appendElement(cardElement, 'p', 'bt-cycle-overview-note', findHelpText())
  const choiceButtons = formOptions.choices.map(({ choiceName, label }) => {
    const choiceButton = appendElement(choiceRow, 'button', 'bt-cycle-symptom-entry-choice-button', label)
    choiceButton.setAttribute('aria-pressed', String(choiceName === chosenName))
    choiceButton.addEventListener('click', function chooseFile() {
      chosenName = choiceName
      helpElement.textContent = findHelpText()
      for (const otherButton of choiceButtons) otherButton.setAttribute('aria-pressed', String(otherButton === choiceButton))
    })
    return choiceButton
  })
  const passwordField = renderSecureMaskedPasswordField(appendElement(cardElement, 'div', ''), { placeholder: formOptions.passwordPlaceholder, onReturnPressed: () => createButton.click() })
  const repeatedPasswordField = renderSecureMaskedPasswordField(appendElement(cardElement, 'div', ''), { placeholder: 'Repeat the password', onReturnPressed: () => createButton.click() })
  const messageElement = appendElement(cardElement, 'p', 'bt-cycle-overview-note')
  messageElement.setAttribute('role', 'status')

  const createButton = appendElement(formOptions.actionBar, 'button', 'bt-cycle-overview-add-button', formOptions.buttonText)
  // The button is seen when the message is not.
  function showMessage(messageText) {
    messageElement.textContent = messageText
    if (typeof messageElement.scrollIntoView === 'function') messageElement.scrollIntoView({ block: 'nearest' })
  }
  createButton.addEventListener('click', async function createChosenFile() {
    if (isCreating) return
    const password = passwordField.readBufferedContent()
    const problemText = eventCallbacks.findProblem()
      || describeFilePasswordProblem(password, repeatedPasswordField.readBufferedContent(), eventCallbacks.checkWhetherIsAppPasscode)
    if (problemText) {
      showMessage(problemText)
      return
    }
    isCreating = true
    createButton.disabled = true
    showMessage('Creating the file…')
    logStep('Creating a password-protected file', { 'kind': chosenName })
    try {
      eventCallbacks.onFileReady(await eventCallbacks.createFile(chosenName, password))
      passwordField.clearBuffer()
      repeatedPasswordField.clearBuffer()
      showMessage(formOptions.createdText)
      logStep('The file is ready to be saved')
    } catch (creationError) {
      logProblem('The file could not be created', creationError)
      showMessage('The file could not be created. Nothing was saved.')
    }
    isCreating = false
    createButton.disabled = false
  })
  const cleanupKeyboard = renderSecureKeyboardForFields(parentElement, [passwordField, repeatedPasswordField])

  return function cleanupProtectedFileForm() {
    cleanupKeyboard()
    passwordField.destroy()
    repeatedPasswordField.destroy()
    cardElement.remove()
    createButton.remove()
  }
}
