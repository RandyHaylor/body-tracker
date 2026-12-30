// "Import from Encrypted File" on the login screen, and "Import User Data File"
// in the menu: pick a data file (.btenc), type its passcode, and its data is
// loaded. From the menu, the user first chooses between merging and replacing.
// Nothing on this device changes until the passcode has opened the file.
//
// Signature: renderImportEncryptedFileFromLocalFileSystemScreen(rootElement, applicationState, eventCallbacks)
//   eventCallbacks: { onLoadRequested(encryptedRecord, passcode): Promise that
//                     rejects with code 'WRONG_PIN' for a wrong passcode. If
//                     it gives an opened file { passcodeIsDifferent, merge(),
//                     replace() }, nothing is stored yet and the user is asked,
//                     onUserRequestedBack() }
// Returns a cleanup function.

import { parseDataFileText } from '../../../persistence/parseDataFileText.js'
import { renderSecureKeyboardForFields } from '../../../secureInput/renderSecureKeyboardForFields.js'
import { renderSecureMaskedPasswordField } from '../../../secureInput/renderSecureMaskedPasswordField.js'
import { DATA_FILE_PROBLEM_TEXTS } from '../../dataFileProblemTexts.js'
import { KEY_PROBLEM_TEXTS } from '../../keyProblemTexts.js'
import { renderImportChoiceQuestion } from '../../widgets/importChoiceQuestion/renderImportChoiceQuestion.js'
import { logProblem } from '../../../logging/logProblem.js'
import { logStep } from '../../../logging/logStep.js'

const LOAD_PROBLEM_TEXTS = {
  WRONG_PIN: 'That passcode does not open this file. Nothing was changed.',
  KEY_NOT_CALCULATED: KEY_PROBLEM_TEXTS.file
}

export function renderImportEncryptedFileFromLocalFileSystemScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  rootElement.replaceChildren()
  rootElement.classList.add('bt-import-encrypted-file-screen-shell')
  let encryptedRecord = null

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const contentElement = appendElement(rootElement, 'div', 'bt-import-encrypted-file-screen-content')
  appendElement(contentElement, 'h2', 'bt-import-encrypted-file-screen-heading', 'Import from Encrypted File')
  appendElement(contentElement, 'p', 'bt-import-encrypted-file-screen-message', 'Choose a data file (.btenc) that was saved from this app.')

  // Not limited to .btenc: phones do not know that ending and would gray the
  // files out. The content is checked instead.
  const fileInput = appendElement(contentElement, 'input', '')
  fileInput.type = 'file'
  fileInput.hidden = true
  appendElement(contentElement, 'button', 'bt-import-encrypted-file-screen-action-button', 'Choose file')
    .addEventListener('click', () => fileInput.click())
  const fileNameElement = appendElement(contentElement, 'p', 'bt-import-encrypted-file-screen-file-name', 'No file chosen')

  const passcodeField = renderSecureMaskedPasswordField(
    appendElement(contentElement, 'div', 'bt-import-encrypted-file-screen-field-host'),
    { placeholder: 'Passcode of this file', onReturnPressed: () => loadButton.click() }
  )
  const statusElement = appendElement(contentElement, 'p', 'bt-import-encrypted-file-screen-message')
  statusElement.setAttribute('role', 'status')
  const loadButton = appendElement(contentElement, 'button', 'bt-import-encrypted-file-screen-action-button', 'Load data')
  loadButton.disabled = true

  fileInput.addEventListener('change', async function readChosenFile() {
    const chosenFile = fileInput.files[0]
    if (!chosenFile) return
    encryptedRecord = null
    loadButton.disabled = true
    fileNameElement.textContent = chosenFile.name
    let parsedFile = { kind: 'notADataFile' }
    try {
      parsedFile = parseDataFileText(await chosenFile.text())
    } catch (readError) {
      logProblem('The chosen file could not be read', readError)
    }
    encryptedRecord = parsedFile.record ?? null
    logStep('A file was chosen', { 'is a data file': encryptedRecord !== null, 'of another version': parsedFile.kind === 'otherVersion', 'size in KB': Math.ceil(chosenFile.size / 1024) || 0 })
    // So that picking the same file again is noticed.
    fileInput.value = ''
    loadButton.disabled = encryptedRecord === null
    statusElement.textContent = DATA_FILE_PROBLEM_TEXTS[parsedFile.kind] ?? ''
  })

  function askThenImport(openedFile) {
    return new Promise((resolve, reject) => {
      const removeQuestion = renderImportChoiceQuestion(rootElement, openedFile, {
        onMergeChosen() {
          logStep('Chosen: merge the file with the data on this device')
          closeThenImport(openedFile.merge)
        },
        onReplaceConfirmed() {
          logStep('Chosen: replace the data on this device with the file')
          closeThenImport(openedFile.replace)
        },
        onCancelled() {
          logStep('Chosen: do not import the file')
          closeThenImport(async () => {})
        }
      })
      function closeThenImport(importData) {
        removeQuestion()
        importData().then(resolve, reject)
      }
    })
  }

  loadButton.addEventListener('click', async function loadChosenFile() {
    const passcode = passcodeField.readBufferedContent()
    if (!passcode) {
      statusElement.textContent = 'Enter the passcode of this file.'
      return
    }
    loadButton.disabled = true
    statusElement.textContent = 'Opening the file…'
    try {
      const openedFile = await eventCallbacks.onLoadRequested(encryptedRecord, passcode)
      // Left meanwhile, or the app locked: ask nothing.
      if (!openedFile || !contentElement.isConnected) return
      await askThenImport(openedFile)
      statusElement.textContent = ''
      loadButton.disabled = false
    } catch (loadError) {
      logProblem('The file could not be opened or stored', loadError)
      statusElement.textContent = LOAD_PROBLEM_TEXTS[loadError.code] ?? 'The file could not be loaded. Nothing was changed.'
      passcodeField.clearBuffer()
      loadButton.disabled = false
    }
  })

  const actionBarElement = appendElement(rootElement, 'div', 'bt-fixed-bottom-action-bar')
  appendElement(actionBarElement, 'button', 'bt-themed-back-button', 'Back')
    .addEventListener('click', () => eventCallbacks.onUserRequestedBack())
  const cleanupKeyboard = renderSecureKeyboardForFields(rootElement, [passcodeField])

  return function cleanupImportEncryptedFileScreen() {
    cleanupKeyboard()
    passcodeField.destroy()
    rootElement.classList.remove('bt-import-encrypted-file-screen-shell')
    rootElement.replaceChildren()
  }
}
