// The backups on Google Drive. A tap on one asks to restore it; the questions
// about that are the caller's.
//
// Signature: renderBackupsScreen(rootElement, applicationState, eventCallbacks)
//   eventCallbacks: { loadBackups(): Promise of the list (see renderBackupList.js),
//                     onRestoreRequested(backup), onCancelled() }
// Returns a cleanup function.

import { logProblem } from '../../../logging/logProblem.js'
import { renderBackupList } from '../../widgets/backupList/renderBackupList.js'

const TITLE_TEXT = 'Backups on Google Drive'
const HELP_TEXT = 'Tap a backup to restore it.'
// The user's reviewed text (2026-12-27).
const DELETED_ENTRIES_TEXT = 'Entries you delete stay in older backups. Copies kept every 24 weeks are never removed.'
const LOADING_TEXT = 'Looking for backups…'
const NO_BACKUPS_TEXT = 'There are no backups yet.'
const FAILED_TEXT = 'The backups could not be loaded. Check your connection.'

export function renderBackupsScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  rootElement.replaceChildren()
  let isClosed = false

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const contentElement = appendElement(rootElement, 'div', 'bt-backups-screen-content bt-scrolling-content')
  appendElement(contentElement, 'h2', 'bt-backups-screen-title', TITLE_TEXT)
  const statusElement = appendElement(contentElement, 'p', 'bt-backups-screen-text')
  statusElement.setAttribute('role', 'status')
  const listElement = appendElement(contentElement, 'div', '')
  appendElement(contentElement, 'p', 'bt-backups-screen-text bt-backups-screen-note', DELETED_ENTRIES_TEXT)

  const actionBar = appendElement(rootElement, 'div', 'bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-themed-back-button', 'Back').addEventListener('click', () => eventCallbacks.onCancelled())
  const tryAgainButton = appendElement(actionBar, 'button', 'bt-drive-screen-main-button bt-cycle-setup-forward-button', 'Try Again')
  tryAgainButton.addEventListener('click', showBackups)

  async function showBackups() {
    tryAgainButton.hidden = true
    statusElement.textContent = LOADING_TEXT
    try {
      const backups = await eventCallbacks.loadBackups()
      if (isClosed) return
      statusElement.textContent = backups.length === 0 ? NO_BACKUPS_TEXT : HELP_TEXT
      renderBackupList(listElement, { backups }, { onBackupChosen(oneBackup) { eventCallbacks.onRestoreRequested(oneBackup) } })
    } catch (loadError) {
      logProblem('The backups on Google Drive could not be listed', loadError)
      if (isClosed) return
      statusElement.textContent = FAILED_TEXT
      tryAgainButton.hidden = false
    }
  }
  showBackups()

  return function cleanupBackupsScreen() {
    isClosed = true
    rootElement.replaceChildren()
  }
}
