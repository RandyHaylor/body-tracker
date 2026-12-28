// The app menu: a panel above the floating menu button at the bottom right. Has
// the buttons of v1's AppMenu.vue with the same labels, plus the cycle and the
// app settings, in groups instead of click-to-expand submenus. A tap next to
// the panel or on the floating button, which is an X here, closes it.
//
// Signature: renderAppMenuScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycleIsTracked, menuWasJustOpened,
//                       deviceSpecificSettings: { googleDriveSyncEnabled } }
//   eventCallbacks: see callbackName below, and onUserRequestedClose()
// Returns a cleanup function.

import { renderInstallPromptButton } from '../../widgets/installPromptButton/renderInstallPromptButton.js'
import { renderFloatingMenuButton } from '../../widgets/floatingMenuButton/renderFloatingMenuButton.js'

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'

// Line icons on a 24 x 24 grid.
const ICON_PATHS = {
  add: 'M12 5v14M5 12h14',
  import: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14',
  export: 'M12 15V4M7.5 8.5 12 4l4.5 4.5M5 20h14',
  remove: 'M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10.5 11v5.5M13.5 11v5.5',
  cycle: 'M19.5 12a7.5 7.5 0 1 1-2.6-5.7M17.5 2.8v3.9h-3.9',
  list: 'M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01',
  graph: 'M4 4v16h16M8 15l3.5-4 3 2.5L20 8',
  table: 'M4 5h16v14H4zM4 10h16M4 14.5h16M10 10v9',
  file: 'M6.5 3.5h7l4 4v13h-11zM13.5 3.5v4h4',
  history: 'M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4v4h4M12 8v4.5l3 1.8',
  key: 'M14.5 9.5a4 4 0 1 0-3.2 3.9L13 15h2v2h2v2h3v-3l-5.7-5.7',
  cloud: 'M7 18.5a4 4 0 0 1-.4-8 5.5 5.5 0 0 1 10.7 1.2A3.4 3.4 0 0 1 17 18.5z',
  settings: 'M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9M15 5.5v4M9 14.5v4',
  privacy: 'M12 3.5 5.5 6v5.5c0 4.2 2.7 7.3 6.5 9 3.8-1.7 6.5-4.8 6.5-9V6z',
  logout: 'M10 4.5H5.5v15H10M14.5 8l4 4-4 4M18.5 12H10'
}

function listMenuGroups({ cycleIsTracked, isGoogleDriveSyncEnabled }) {
  return [
    {
      heading: 'Topic Management',
      items: [
        { name: 'new-topic-button', label: 'New Topic', icon: 'add', callbackName: 'onUserChoseNewTopic' },
        { name: 'topic-settings-button', label: 'Topic settings', icon: 'settings', callbackName: 'onUserChoseTopicSettings' },
        { name: 'import-topic-button', label: 'Import Topic', icon: 'import', callbackName: 'onUserChoseImportTopic' },
        { name: 'export-topic-template-button', label: 'Export Topic Template', icon: 'export', callbackName: 'onUserChoseExportTopicTemplate' },
        { name: 'remove-topics-button', label: 'Remove Topics', icon: 'remove', isDanger: true, callbackName: 'onUserChoseRemoveTopics' },
        cycleIsTracked
          ? { name: 'cycle-button', label: 'Remove cycle', icon: 'cycle', isDanger: true, callbackName: 'onUserChoseRemoveCycle' }
          : { name: 'cycle-button', label: 'Track your cycle', icon: 'cycle', callbackName: 'onUserChoseTrackCycle' }
      ]
    },
    {
      heading: 'Entry Management',
      items: [
        { name: 'my-entries-button', label: 'My Entries', icon: 'list', callbackName: 'onUserChoseMyEntries' },
        { name: 'reports-button', label: 'Reports and graphs', icon: 'graph', callbackName: 'onUserChoseReports' }
      ]
    },
    {
      heading: 'Your data',
      items: [
        { name: 'export-csv-button', label: 'Export CSV', icon: 'table', callbackName: 'onUserChoseExportCsv' },
        { name: 'export-user-data-file-button', label: 'Export User Data File', icon: 'file', callbackName: 'onUserChoseExportUserDataFile' },
        { name: 'import-user-data-file-button', label: 'Import User Data File', icon: 'import', callbackName: 'onUserChoseImportUserDataFile' },
        isGoogleDriveSyncEnabled
          ? { name: 'disable-google-drive-sync-button', label: 'Disable Google Drive Sync', icon: 'cloud', isDanger: true, callbackName: 'onUserChoseDisableGoogleDriveSync' }
          : { name: 'enable-google-drive-sync-button', label: 'Enable Google Drive Sync', icon: 'cloud', callbackName: 'onUserChoseEnableGoogleDriveSync' },
        ...(isGoogleDriveSyncEnabled
          ? [{ name: 'backups-button', label: 'Backups on Google Drive', icon: 'history', callbackName: 'onUserChoseBackups' }]
          : [])
      ]
    },
    {
      heading: 'App',
      items: [
        { name: 'options-button', label: 'App settings', icon: 'settings', callbackName: 'onUserChoseOptions' },
        { name: 'change-passcode-button', label: 'Change passcode', icon: 'key', callbackName: 'onUserChoseChangePasscode' },
        { name: 'privacy-policy-button', label: 'Privacy Policy', icon: 'privacy', callbackName: 'onUserChosePrivacyPolicy' },
        { name: 'logout-button', label: 'Log Out', icon: 'logout', isDanger: true, callbackName: 'onUserChoseLogout' }
      ]
    }
  ]
}

export function renderAppMenuScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const { cycleIsTracked, menuWasJustOpened, deviceSpecificSettings } = applicationState || {}
  rootElement.replaceChildren()

  function callBack(callbackName) {
    if (eventCallbacks && typeof eventCallbacks[callbackName] === 'function') eventCallbacks[callbackName]()
  }

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    parentElement.appendChild(createdElement)
    return createdElement
  }

  function appendIcon(parentElement, iconName) {
    const iconElement = ownerDocument.createElementNS(SVG_NAMESPACE, 'svg')
    iconElement.setAttribute('class', 'bt-app-menu-screen-item-icon')
    iconElement.setAttribute('viewBox', '0 0 24 24')
    iconElement.setAttribute('aria-hidden', 'true')
    const pathElement = ownerDocument.createElementNS(SVG_NAMESPACE, 'path')
    pathElement.setAttribute('d', ICON_PATHS[iconName])
    iconElement.appendChild(pathElement)
    parentElement.appendChild(iconElement)
  }

  appendElement(rootElement, 'div', 'bt-app-menu-screen-backdrop')
    .addEventListener('click', () => callBack('onUserRequestedClose'))

  const panelElement = appendElement(rootElement, 'nav', 'bt-app-menu-screen-panel')
  panelElement.setAttribute('aria-label', 'Menu')
  if (menuWasJustOpened) panelElement.classList.add('bt-app-menu-screen-panel--opens')
  for (const oneGroup of listMenuGroups({
    cycleIsTracked, isGoogleDriveSyncEnabled: Boolean(deviceSpecificSettings && deviceSpecificSettings.googleDriveSyncEnabled)
  })) {
    const groupElement = appendElement(panelElement, 'div', 'bt-app-menu-screen-group')
    appendElement(groupElement, 'div', 'bt-app-menu-screen-section-heading', oneGroup.heading)
    for (const { name, label, icon, isDanger, callbackName } of oneGroup.items) {
      const itemButton = appendElement(groupElement, 'button', 'bt-app-menu-screen-item bt-app-menu-screen-' + name)
      itemButton.type = 'button'
      if (isDanger) itemButton.classList.add('bt-app-menu-screen-item--danger')
      appendIcon(itemButton, icon)
      appendElement(itemButton, 'span', 'bt-app-menu-screen-item-label', label)
      itemButton.addEventListener('click', () => callBack(callbackName))
    }
  }

  const removeInstallButton = renderInstallPromptButton(appendElement(panelElement, 'div', 'bt-app-menu-screen-install'), {}, {})

  const removeMenuButton = renderFloatingMenuButton(rootElement, {
    isMenuOpen: true, wasJustChanged: Boolean(menuWasJustOpened)
  }, { onTapped: () => callBack('onUserRequestedClose') })

  return function cleanupAppMenuScreen() {
    removeInstallButton()
    removeMenuButton()
    rootElement.replaceChildren()
  }
}
