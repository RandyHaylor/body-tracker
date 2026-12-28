// The backups on Google Drive, each a button with its day.
//
// Signature: renderBackupList(rootElement, { backups }, { onBackupChosen(backup) })
//   backups: [{ id, kind: 'backup' | 'kept' (a copy that is never removed),
//               calendarDate: '2026-12-21' }], newest first
// Returns a function that removes the list.

import { formatWeekdayAndDate } from '../../formatting/formatWeekdayAndDate.js'

const KEPT_TEXT = 'Permanent copy'

export function renderBackupList(rootElement, { backups }, { onBackupChosen }) {
  const ownerDocument = rootElement.ownerDocument
  const listElement = ownerDocument.createElement('ul')
  listElement.className = 'bt-backup-list'
  for (const oneBackup of backups) {
    const itemElement = ownerDocument.createElement('li')
    const backupButton = ownerDocument.createElement('button')
    backupButton.type = 'button'
    backupButton.className = 'bt-backup-list-item'
    backupButton.textContent = formatWeekdayAndDate(oneBackup.calendarDate)
    if (oneBackup.kind === 'kept') {
      const keptElement = ownerDocument.createElement('span')
      keptElement.className = 'bt-backup-list-kept'
      keptElement.textContent = KEPT_TEXT
      backupButton.append(' ', keptElement)
    }
    backupButton.addEventListener('click', () => onBackupChosen(oneBackup))
    itemElement.appendChild(backupButton)
    listElement.appendChild(itemElement)
  }
  rootElement.appendChild(listElement)
  return () => listElement.remove()
}
