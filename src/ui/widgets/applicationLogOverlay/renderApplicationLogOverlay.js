import {
  getAllApplicationLogEntriesNewestFirst,
  subscribeToApplicationLogEntryChanges
} from '../../../logging/applicationLogEntryStoreState.js'

const levelToCssColorMap = {
  error: 'var(--color-log-error)',
  warn: 'var(--color-log-warning)',
  info: 'var(--color-log-information)',
  log: 'var(--color-log-other)'
}

function formatTimestampAsHoursMinutesSeconds(timestampInMilliseconds) {
  const dateObject = new Date(timestampInMilliseconds)
  const hoursTwoDigit = String(dateObject.getHours()).padStart(2, '0')
  const minutesTwoDigit = String(dateObject.getMinutes()).padStart(2, '0')
  const secondsTwoDigit = String(dateObject.getSeconds()).padStart(2, '0')
  return hoursTwoDigit + ':' + minutesTwoDigit + ':' + secondsTwoDigit
}

export function renderApplicationLogOverlay(overlayOptions) {
  const optionsToUse = overlayOptions || {}
  const hostElement = optionsToUse.hostElement || document.body
  const onCloseClickedCallback = optionsToUse.onCloseClicked

  const rootOverlayElement = document.createElement('div')
  rootOverlayElement.className = 'bt-application-log-overlay-root'

  const closeButtonElement = document.createElement('button')
  closeButtonElement.type = 'button'
  closeButtonElement.className = 'bt-application-log-overlay-close-button'
  closeButtonElement.setAttribute('aria-label', 'Close application log overlay')
  closeButtonElement.textContent = '×'
  rootOverlayElement.appendChild(closeButtonElement)

  const entriesContainerElement = document.createElement('div')
  entriesContainerElement.className = 'bt-application-log-overlay-entries-container'
  rootOverlayElement.appendChild(entriesContainerElement)

  function rebuildEntriesContainerFromStore() {
    entriesContainerElement.textContent = ''
    const allEntriesNewestFirst = getAllApplicationLogEntriesNewestFirst()
    for (const oneLogEntry of allEntriesNewestFirst) {
      const rowElement = document.createElement('div')
      rowElement.className = 'bt-application-log-overlay-entry-row'

      const timestampElement = document.createElement('span')
      timestampElement.className = 'bt-application-log-overlay-entry-timestamp'
      timestampElement.textContent = formatTimestampAsHoursMinutesSeconds(oneLogEntry.timestampInMilliseconds)
      rowElement.appendChild(timestampElement)

      const levelElement = document.createElement('span')
      levelElement.className = 'bt-application-log-overlay-entry-level'
      levelElement.textContent = oneLogEntry.level
      const levelColor = levelToCssColorMap[oneLogEntry.level] || levelToCssColorMap.log
      levelElement.style.color = levelColor
      rowElement.appendChild(levelElement)

      const messageElement = document.createElement('span')
      messageElement.className = 'bt-application-log-overlay-entry-message'
      const formattedTrailingArguments = oneLogEntry.formattedArguments
        ? ' ' + oneLogEntry.formattedArguments
        : ''
      messageElement.textContent = oneLogEntry.message + formattedTrailingArguments
      rowElement.appendChild(messageElement)

      entriesContainerElement.appendChild(rowElement)
    }
  }

  rebuildEntriesContainerFromStore()
  const unsubscribeFromStoreChanges = subscribeToApplicationLogEntryChanges(rebuildEntriesContainerFromStore)

  let hasBeenDestroyed = false
  function destroyApplicationLogOverlay() {
    if (hasBeenDestroyed) return
    hasBeenDestroyed = true
    unsubscribeFromStoreChanges()
    if (rootOverlayElement.parentNode) {
      rootOverlayElement.parentNode.removeChild(rootOverlayElement)
    }
  }

  closeButtonElement.addEventListener('click', () => {
    if (typeof onCloseClickedCallback === 'function') {
      onCloseClickedCallback()
    } else {
      destroyApplicationLogOverlay()
    }
  })

  hostElement.appendChild(rootOverlayElement)

  return { destroy: destroyApplicationLogOverlay }
}
