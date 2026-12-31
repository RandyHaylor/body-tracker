// A new password for an exported file, for every form that makes one: typed twice, with its
// rules, or generated. A generated one is shown, because it has to be given to someone. It
// can be copied, also after the file was made and the fields are empty again.
//
// Signature: renderFilePasswordFields(parentElement, { placeholder }, eventCallbacks)
//   eventCallbacks: { onReturnPressed(), checkWhetherIsAppPasscode(password) }
// Returns { secureFields (for the keyboard), readPassword(), describeProblem(): text for the
//           user or null, clearFields(): once the file is made, destroy() }.

import { logProblem } from '../../../logging/logProblem.js'
import { describeFilePasswordProblem } from '../../../report/describeFilePasswordProblem.js'
import { SHORTEST_FILE_PASSWORD } from '../../../report/filePasswordRules.js'
import { generateFilePassword } from '../../../report/generateFilePassword.js'
import { renderSecureMaskedPasswordField } from '../../../secureInput/renderSecureMaskedPasswordField.js'
import { renderCheckedPasscodeRules } from '../passcodeRules/renderCheckedPasscodeRules.js'

const COPIED_TEXT = 'Copied. Other apps can read what is copied, so copy something else once you have sent it.'
const NOT_COPIED_TEXT = 'It could not be copied. Write it down instead.'

export function renderFilePasswordFields(parentElement, { placeholder }, { onReturnPressed, checkWhetherIsAppPasscode }) {
  const ownerDocument = parentElement.ownerDocument
  // What "Copy password" copies; stays when the fields are emptied after the file is made.
  let currentPassword = ''
  let fieldsAreFilledByApp = false

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const rootElement = appendElement(parentElement, 'div', 'bt-file-password-fields')
  const passwordField = renderSecureMaskedPasswordField(appendElement(rootElement, 'div', ''), { placeholder, onReturnPressed, onContentChanged: noteTypedPassword })
  const passwordRules = renderCheckedPasscodeRules(rootElement, {
    shortestLength: SHORTEST_FILE_PASSWORD, secretName: 'password', onCheckLoaded: () => passwordRules.showPasscode(passwordField.readBufferedContent())
  })
  const repeatedField = renderSecureMaskedPasswordField(appendElement(rootElement, 'div', ''), { placeholder: 'Repeat the password', onReturnPressed })

  const buttonRow = appendElement(rootElement, 'div', 'bt-file-password-fields-buttons')
  const generateButton = appendElement(buttonRow, 'button', 'bt-file-password-fields-button', 'Generate password')
  const copyButton = appendElement(buttonRow, 'button', 'bt-file-password-fields-button', 'Copy password')
  const generatedElement = appendElement(rootElement, 'p', 'bt-file-password-fields-generated')
  generatedElement.setAttribute('aria-label', 'Generated password')
  const statusElement = appendElement(rootElement, 'p', 'bt-file-password-fields-status')
  statusElement.setAttribute('role', 'status')

  function showPassword(password, isGenerated) {
    currentPassword = password
    copyButton.disabled = password === ''
    generatedElement.textContent = isGenerated ? password : ''
    generatedElement.hidden = !isGenerated
    statusElement.textContent = ''
  }
  function noteTypedPassword() {
    const typedPassword = passwordField.readBufferedContent()
    passwordRules.showPasscode(typedPassword)
    if (!fieldsAreFilledByApp) showPassword(typedPassword, false)
  }
  function fillFields(text) {
    fieldsAreFilledByApp = true
    for (const oneField of [passwordField, repeatedField]) {
      oneField.clearBuffer()
      if (text) oneField.fieldRegistration.appendCharacter(text)
    }
    fieldsAreFilledByApp = false
  }

  generateButton.addEventListener('click', function useGeneratedPassword() {
    const generatedPassword = generateFilePassword()
    fillFields(generatedPassword)
    showPassword(generatedPassword, true)
  })
  copyButton.addEventListener('click', async function copyPassword() {
    try {
      await ownerDocument.defaultView.navigator.clipboard.writeText(currentPassword)
      statusElement.textContent = COPIED_TEXT
    } catch (copyError) {
      logProblem('The password could not be copied', copyError)
      statusElement.textContent = NOT_COPIED_TEXT
    }
  })
  showPassword('', false)

  return {
    secureFields: [passwordField, repeatedField],
    readPassword: () => passwordField.readBufferedContent(),
    describeProblem: () => describeFilePasswordProblem(passwordField.readBufferedContent(), repeatedField.readBufferedContent(), {
      checkWhetherIsAccepted: passwordRules.checkWhetherIsAccepted, checkWhetherIsAppPasscode
    }),
    clearFields() { fillFields('') },
    destroy() {
      passwordRules.stop()
      passwordField.destroy()
      repeatedField.destroy()
      rootElement.remove()
    }
  }
}
