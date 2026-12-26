// Slim collapsible global menu bar mounted at the top of the application
// shell. Collapsed by default — only a small right-aligned caret is visible.
// Clicking the slim bar toggles the `is-expanded` class which reveals the
// expanded panel containing the Log / Admin / Delete Local Files buttons.

import { installApplicationLogCaptureFromConsoleMethods } from '../../logging/installApplicationLogCaptureFromConsoleMethods.js'
import { renderApplicationLogOverlay } from '../widgets/applicationLogOverlay/renderApplicationLogOverlay.js'
import { wipeAllLocallyStoredUserData } from '../../persistence/wipeAllLocallyStoredUserData.js'

let consoleCaptureHasBeenInstalled = false

function installConsoleCaptureOnceAcrossLifetime() {
  if (consoleCaptureHasBeenInstalled) return
  consoleCaptureHasBeenInstalled = true
  if (typeof window !== 'undefined' && window.console) {
    installApplicationLogCaptureFromConsoleMethods(window.console)
  } else if (typeof console !== 'undefined') {
    installApplicationLogCaptureFromConsoleMethods(console)
  }
}

export function renderApplicationGlobalMenuBar(menuBarOptions) {
  const optionsToUse = menuBarOptions || {}
  const hostElement = optionsToUse.hostElement || document.body
  const onLogButtonClickedCallback = optionsToUse.onLogButtonClicked
  const onAfterDeleteLocalFilesCallback = optionsToUse.onAfterDeleteLocalFiles
  const confirmDialogFunction = optionsToUse.confirmDialogFunction
    || ((messageText) => (typeof window !== 'undefined' ? window.confirm(messageText) : false))
  const wipeLocalDataFunction = optionsToUse.wipeLocalDataFunction || wipeAllLocallyStoredUserData

  installConsoleCaptureOnceAcrossLifetime()

  const slimBarElement = document.createElement('div')
  slimBarElement.className = 'application-top-menu-slim-bar'

  const expandToggleButton = document.createElement('button')
  expandToggleButton.type = 'button'
  expandToggleButton.className = 'application-top-menu-expand-toggle'
  expandToggleButton.setAttribute('aria-label', 'Toggle global menu')
  expandToggleButton.textContent = '◀'
  slimBarElement.appendChild(expandToggleButton)

  const expandedPanelElement = document.createElement('div')
  expandedPanelElement.className = 'application-top-menu-expanded-panel'

  const logButtonElement = document.createElement('button')
  logButtonElement.type = 'button'
  logButtonElement.className = 'application-top-menu-log-button'
  logButtonElement.textContent = 'Log'
  expandedPanelElement.appendChild(logButtonElement)

  const adminButtonElement = document.createElement('button')
  adminButtonElement.type = 'button'
  adminButtonElement.className = 'application-top-menu-admin-button'
  adminButtonElement.textContent = 'Admin'
  expandedPanelElement.appendChild(adminButtonElement)

  const deleteLocalFilesButton = document.createElement('button')
  deleteLocalFilesButton.type = 'button'
  deleteLocalFilesButton.className = 'application-top-menu-delete-local-files-button'
  deleteLocalFilesButton.textContent = 'Delete Local Files'
  expandedPanelElement.appendChild(deleteLocalFilesButton)

  hostElement.appendChild(slimBarElement)
  hostElement.appendChild(expandedPanelElement)

  function toggleExpandedClass() {
    hostElement.classList.toggle('is-expanded')
  }
  slimBarElement.addEventListener('click', toggleExpandedClass)

  let currentlyMountedLogOverlayHandle = null
  function defaultOpenLogOverlay() {
    if (currentlyMountedLogOverlayHandle) return
    currentlyMountedLogOverlayHandle = renderApplicationLogOverlay({
      onCloseClicked: function onLogOverlayCloseClicked() {
        if (currentlyMountedLogOverlayHandle) {
          currentlyMountedLogOverlayHandle.destroy()
          currentlyMountedLogOverlayHandle = null
        }
      }
    })
  }
  function handleLogButtonClicked() {
    if (typeof onLogButtonClickedCallback === 'function') {
      onLogButtonClickedCallback()
    } else {
      defaultOpenLogOverlay()
    }
  }
  logButtonElement.addEventListener('click', handleLogButtonClicked)

  function handleAdminButtonClicked() {
    if (typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert('Admin tools placeholder')
    }
  }
  adminButtonElement.addEventListener('click', handleAdminButtonClicked)

  async function handleDeleteLocalFilesButtonClicked() {
    const userConfirmed = confirmDialogFunction('Delete ALL local data? This cannot be undone.')
    if (!userConfirmed) return
    await wipeLocalDataFunction()
    if (typeof onAfterDeleteLocalFilesCallback === 'function') {
      onAfterDeleteLocalFilesCallback()
    }
  }
  deleteLocalFilesButton.addEventListener('click', handleDeleteLocalFilesButtonClicked)

  let hasBeenDestroyed = false
  function destroyGlobalMenuBar() {
    if (hasBeenDestroyed) return
    hasBeenDestroyed = true
    slimBarElement.removeEventListener('click', toggleExpandedClass)
    if (currentlyMountedLogOverlayHandle) {
      currentlyMountedLogOverlayHandle.destroy()
      currentlyMountedLogOverlayHandle = null
    }
  }

  return {
    slimBarElement: slimBarElement,
    expandedPanelElement: expandedPanelElement,
    destroy: destroyGlobalMenuBar
  }
}
