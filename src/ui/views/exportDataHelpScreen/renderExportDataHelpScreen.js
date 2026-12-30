// "Export Your Data": the three ways to get data out, explained, with the
// buttons that do it.
//
// Signature: renderExportDataHelpScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { deviceSpecificSettings: { googleDriveSyncEnabled } }
//   eventCallbacks: { onUserChoseEnableGoogleDriveSync(), onUserChoseDisableGoogleDriveSync(),
//                     onUserDataFileRequested(): Promise,
//                     onCsvArchiveRequested(password): Promise,
//                     checkWhetherIsAppPasscode(password), onDone() }
// Returns a cleanup function.

import { describeFilePasswordProblem } from '../../../report/describeFilePasswordProblem.js'
import { renderSecureKeyboardForFields } from '../../../secureInput/renderSecureKeyboardForFields.js'
import { renderSecureMaskedPasswordField } from '../../../secureInput/renderSecureMaskedPasswordField.js'
import { logProblem } from '../../../logging/logProblem.js'
import { logStep } from '../../../logging/logStep.js'

const CREATION_FAILED_TEXT = 'The file could not be created. Nothing was saved.'

export function renderExportDataHelpScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  rootElement.replaceChildren()

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const screenContainer = appendElement(rootElement, 'div', 'bt-export-data-help-screen-container bt-scrolling-content')
  appendElement(screenContainer, 'h2', 'bt-export-data-help-screen-heading', 'Export Your Data')

  function appendSection(sectionName, titleText, bodyText) {
    const sectionElement = appendElement(screenContainer, 'div', 'bt-export-data-help-screen-section')
    sectionElement.setAttribute('data-export-section', sectionName)
    appendElement(sectionElement, 'h3', 'bt-export-data-help-screen-section-title', titleText)
    appendElement(sectionElement, 'p', 'bt-export-data-help-screen-section-body', bodyText)
    return sectionElement
  }

  // A button that makes one file and says how it went.
  //   findProblem(): text for the user, or null
  function appendFileButton(sectionElement, buttonText, { findProblem, createFile, createdText }) {
    const fileButton = appendElement(sectionElement, 'button', 'bt-export-data-help-screen-action-button', buttonText)
    const statusElement = appendElement(sectionElement, 'p', 'bt-export-data-help-screen-section-body')
    statusElement.setAttribute('role', 'status')
    fileButton.addEventListener('click', async function createRequestedFile() {
      const problemText = findProblem()
      if (problemText) {
        statusElement.textContent = problemText
        return
      }
      fileButton.disabled = true
      logStep('Creating a file to save')
      statusElement.textContent = 'Creating the file…'
      try {
        await createFile()
        statusElement.textContent = createdText
        logStep('The file is ready to be saved')
      } catch (creationError) {
        logProblem('The file could not be created', creationError)
        statusElement.textContent = CREATION_FAILED_TEXT
      }
      fileButton.disabled = false
    })
    return fileButton
  }

  const googleDriveSection = appendSection(
    'googleDrive', 'Google Drive Sync',
    'Backs up your encrypted data to your own Google Drive, for safety and for other devices.'
  )
  const isGoogleDriveSyncEnabled = Boolean(applicationState.deviceSpecificSettings?.googleDriveSyncEnabled)
  appendElement(
    googleDriveSection, 'button', 'bt-export-data-help-screen-action-button',
    isGoogleDriveSyncEnabled ? 'Disable Google Drive Sync' : 'Enable Google Drive Sync'
  ).addEventListener('click', () => {
    if (isGoogleDriveSyncEnabled) eventCallbacks.onUserChoseDisableGoogleDriveSync()
    else eventCallbacks.onUserChoseEnableGoogleDriveSync()
  })

  const userDataSection = appendSection(
    'userDataFile', 'Data File (.btenc)',
    'Everything in the app, in one encrypted file. Load it on any device with "Import from Encrypted File" on the login screen.'
  )
  appendFileButton(userDataSection, 'Save data file', {
    findProblem: () => null,
    createFile: () => eventCallbacks.onUserDataFileRequested(),
    createdText: 'File created. It opens only with your current passcode. Without the passcode nobody can open it, and it cannot be reset.'
  })

  const csvSection = appendSection(
    'csv', 'CSV Table',
    'Your entries, periods and estimates (marked as estimated) as a table for Excel, Google Sheets or other programs, in a password-protected zip file. On Windows it needs a program like 7-Zip. It cannot be loaded back into the app.'
  )
  const passwordField = renderSecureMaskedPasswordField(appendElement(csvSection, 'div', ''), { placeholder: 'Password for this file', onReturnPressed: () => csvButton.click() })
  const repeatedPasswordField = renderSecureMaskedPasswordField(appendElement(csvSection, 'div', ''), { placeholder: 'Repeat the password', onReturnPressed: () => csvButton.click() })
  const csvButton = appendFileButton(csvSection, 'Save CSV archive', {
    findProblem: () => describeFilePasswordProblem(
      passwordField.readBufferedContent(), repeatedPasswordField.readBufferedContent(), eventCallbacks.checkWhetherIsAppPasscode
    ),
    async createFile() {
      await eventCallbacks.onCsvArchiveRequested(passwordField.readBufferedContent())
      passwordField.clearBuffer()
      repeatedPasswordField.clearBuffer()
    },
    createdText: 'Archive created. If you share it, give the password separately, never in the same email.'
  })

  const actionBar = appendElement(rootElement, 'div', 'bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-export-data-help-screen-close-button', 'Close')
    .addEventListener('click', () => eventCallbacks.onDone())
  const cleanupKeyboard = renderSecureKeyboardForFields(rootElement, [passwordField, repeatedPasswordField])

  return function cleanupExportDataHelpScreen() {
    cleanupKeyboard()
    passwordField.destroy()
    repeatedPasswordField.destroy()
    rootElement.replaceChildren()
  }
}
