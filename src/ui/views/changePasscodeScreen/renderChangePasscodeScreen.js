// Changes the passcode: the current one, then the new one twice, with the same
// rules as when one is created. After a backup was restored, only the new one.
//
// Signature: renderChangePasscodeScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { currentPasscodeIsAsked }
//   eventCallbacks:   { onPasscodeChangeRequested({ currentPasscode?, newPasscode }),
//                       onCancelled() }
//     The first gives a promise: of nothing if it worked, else of 'wrongPasscode'
//     (the current one) or 'failed'. The screen says so and stays.
// Returns a cleanup function.

import { checkWhetherPasscodesAreEqual } from '../../../security/checkWhetherPasscodesAreEqual.js'
import { logProblem } from '../../../logging/logProblem.js'
import { renderSecureKeyboardForFields } from '../../../secureInput/renderSecureKeyboardForFields.js'
import { renderSecureMaskedPasswordField } from '../../../secureInput/renderSecureMaskedPasswordField.js'
import { renderCheckedPasscodeRules } from '../../widgets/passcodeRules/renderCheckedPasscodeRules.js'
import { describeTaskProblem } from '../../widgets/questionWindow/describeTaskProblem.js'

const FORGETTING_WARNING_TEXT = 'Your data cannot be recovered if you forget your passcode. There is no reset option. Please store it somewhere safe.'
// The user's reviewed text (2026-12-27).
const FORMER_PASSCODE_TEXT = 'Backups and data files made before now still need your former passcode.'
const MISMATCH_TEXT = 'Passcodes do not match'
const WORKING_TEXT = 'One moment…'
const WRONG_CURRENT_PASSCODE_TEXT = 'Your current passcode is incorrect. Please try again.'

export function renderChangePasscodeScreen(rootElement, { currentPasscodeIsAsked }, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  rootElement.replaceChildren()
  const actionText = currentPasscodeIsAsked ? 'Change passcode' : 'Set passcode'
  let isWorking = false
  let isClosed = false

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const contentElement = appendElement(rootElement, 'div', 'bt-change-passcode-screen-content bt-scrolling-content')
  appendElement(contentElement, 'h2', 'bt-change-passcode-screen-title', currentPasscodeIsAsked ? 'Change passcode' : 'Set a new passcode')
  appendElement(contentElement, 'p', 'bt-change-passcode-screen-text', FORGETTING_WARNING_TEXT)
  appendElement(contentElement, 'p', 'bt-change-passcode-screen-text', FORMER_PASSCODE_TEXT)

  function appendField(labelText, placeholder) {
    appendElement(contentElement, 'div', 'bt-change-passcode-screen-label', labelText)
    return renderSecureMaskedPasswordField(appendElement(contentElement, 'div', ''), {
      placeholder, onContentChanged() { updateScreen() }, onReturnPressed: () => changeButton.click()
    })
  }
  const currentField = currentPasscodeIsAsked ? appendField('Current passcode', 'Enter current passcode') : null
  const newField = appendField('New passcode', 'Enter new passcode')
  const passcodeRules = renderCheckedPasscodeRules(contentElement, { onCheckLoaded: () => updateScreen() })
  const repeatedField = appendField('Confirm new passcode', 'Confirm new passcode')
  const statusElement = appendElement(contentElement, 'p', 'bt-change-passcode-screen-status', '')
  statusElement.setAttribute('role', 'status')

  const actionBar = appendElement(rootElement, 'div', 'bt-fixed-bottom-action-bar')
  const cancelButton = appendElement(actionBar, 'button', 'bt-themed-back-button', 'Cancel')
  cancelButton.addEventListener('click', () => eventCallbacks.onCancelled())
  const changeButton = appendElement(actionBar, 'button', 'bt-drive-screen-main-button bt-cycle-setup-forward-button', actionText)
  changeButton.addEventListener('click', changePasscode)

  const secureFields = [currentField, newField, repeatedField].filter(Boolean)
  const cleanupKeyboard = renderSecureKeyboardForFields(rootElement, secureFields)

  function showStatus(statusText) {
    statusElement.classList.toggle('bt-change-passcode-screen-status--problem', statusText !== WORKING_TEXT)
    statusElement.textContent = statusText
    if (statusText && typeof statusElement.scrollIntoView === 'function') statusElement.scrollIntoView({ block: 'nearest' })
  }
  function updateButtons() {
    const newPasscode = newField.readBufferedContent()
    const isComplete = (!currentField || currentField.readBufferedContent().length > 0)
      && checkWhetherPasscodesAreEqual(newPasscode, repeatedField.readBufferedContent()) && passcodeRules.checkWhetherIsAccepted(newPasscode)
    changeButton.disabled = isWorking || !isComplete
    cancelButton.disabled = isWorking
  }
  function updateScreen() {
    const newPasscode = newField.readBufferedContent()
    const repeatedPasscode = repeatedField.readBufferedContent()
    passcodeRules.showPasscode(newPasscode)
    showStatus(newPasscode && repeatedPasscode && !checkWhetherPasscodesAreEqual(newPasscode, repeatedPasscode) ? MISMATCH_TEXT : '')
    updateButtons()
  }

  async function changePasscode() {
    isWorking = true
    updateButtons()
    showStatus(WORKING_TEXT)
    let problemName = null
    try {
      problemName = await eventCallbacks.onPasscodeChangeRequested({
        ...(currentField ? { currentPasscode: currentField.readBufferedContent() } : {}), newPasscode: newField.readBufferedContent()
      })
    } catch (changeError) {
      logProblem('The passcode could not be changed', changeError)
      problemName = 'failed'
    }
    if (!problemName || isClosed) return
    isWorking = false
    if (problemName === 'wrongPasscode') currentField?.clearBuffer()
    updateButtons()
    showStatus(problemName === 'wrongPasscode' ? WRONG_CURRENT_PASSCODE_TEXT : describeTaskProblem(problemName))
  }
  updateScreen()

  return function cleanupChangePasscodeScreen() {
    isClosed = true
    passcodeRules.stop()
    cleanupKeyboard()
    for (const oneField of secureFields) oneField.destroy()
    rootElement.replaceChildren()
  }
}
