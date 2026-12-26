// In-page application menu screen. Mirrors the v1 AppMenu.vue button set
// (https://.../src/components/AppMenu.vue) verbatim labels, flattened so
// each submenu's items appear with a section heading instead of a click-
// to-expand toggle. Routing wires each button to the corresponding v2
// screen via the host-supplied callback.
//
// v1 button labels (verbatim):
//   Topic Management section: New Topic, Import Topic, Export Topic
//     Template, Remove Topics (red).
//   Entry Management section: My Entries, My Graphs.
//   Root:
//     Export CSV, Export User Data File,
//     Enable Google Drive Sync (when not enabled) OR
//     Disable Google Drive Sync (red, when enabled),
//     App settings (v2: lock time and colors),
//     Log Out (red),
//     Privacy Policy (secondary).
// It is closed with the floating menu button, which is an X here.
//
// applicationState.deviceSpecificSettings.googleDriveSyncEnabled toggles
// the Drive button label between Enable and Disable.

import { renderFloatingMenuButton } from '../../widgets/floatingMenuButton/renderFloatingMenuButton.js'

const SECTION_HEADING_TOPIC_MANAGEMENT_TEXT = 'Topic Management'
const SECTION_HEADING_ENTRY_MANAGEMENT_TEXT = 'Entry Management'
const NEW_TOPIC_BUTTON_LABEL_TEXT = 'New Topic'
const IMPORT_TOPIC_BUTTON_LABEL_TEXT = 'Import Topic'
const EXPORT_TOPIC_TEMPLATE_BUTTON_LABEL_TEXT = 'Export Topic Template'
const REMOVE_TOPICS_BUTTON_LABEL_TEXT = 'Remove Topics'
const MY_ENTRIES_BUTTON_LABEL_TEXT = 'My Entries'
const MY_GRAPHS_BUTTON_LABEL_TEXT = 'My Graphs'
const EXPORT_CSV_BUTTON_LABEL_TEXT = 'Export CSV'
const EXPORT_USER_DATA_FILE_BUTTON_LABEL_TEXT = 'Export User Data File'
const ENABLE_GOOGLE_DRIVE_SYNC_BUTTON_LABEL_TEXT = 'Enable Google Drive Sync'
const DISABLE_GOOGLE_DRIVE_SYNC_BUTTON_LABEL_TEXT = 'Disable Google Drive Sync'
const OPTIONS_BUTTON_LABEL_TEXT = 'App settings'
const LOGOUT_BUTTON_LABEL_TEXT = 'Log Out'
const PRIVACY_POLICY_BUTTON_LABEL_TEXT = 'Privacy Policy'

function appendButtonElement(parentElement, ownerDocument, classNameSuffix, labelText, danger, onClickHandler) {
  const buttonElement = ownerDocument.createElement('button')
  buttonElement.type = 'button'
  buttonElement.className =
    'bt-app-menu-screen-item bt-app-menu-screen-' + classNameSuffix +
    (danger ? ' bt-app-menu-screen-item--danger' : '')
  buttonElement.textContent = labelText
  buttonElement.addEventListener('click', onClickHandler)
  parentElement.appendChild(buttonElement)
  return { buttonElement, onClickHandler }
}

function appendSectionHeading(parentElement, ownerDocument, text) {
  const headingElement = ownerDocument.createElement('div')
  headingElement.className = 'bt-app-menu-screen-section-heading'
  headingElement.textContent = text
  parentElement.appendChild(headingElement)
}

export function renderAppMenuScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const callbacksToUse = eventCallbacks || {}
  rootElement.replaceChildren()

  const isGoogleDriveSyncEnabled = !!(
    applicationState &&
    applicationState.deviceSpecificSettings &&
    applicationState.deviceSpecificSettings.googleDriveSyncEnabled
  )

  const menuPanelElement = ownerDocument.createElement('div')
  menuPanelElement.className = 'bt-app-menu-screen-panel'
  rootElement.appendChild(menuPanelElement)

  // --- Topic Management section ---
  appendSectionHeading(menuPanelElement, ownerDocument, SECTION_HEADING_TOPIC_MANAGEMENT_TEXT)
  const newTopicListener = appendButtonElement(menuPanelElement, ownerDocument, 'new-topic-button', NEW_TOPIC_BUTTON_LABEL_TEXT, false, function handleNewTopicClick() {
    if (typeof callbacksToUse.onUserChoseNewTopic === 'function') callbacksToUse.onUserChoseNewTopic()
  })
  const importTopicListener = appendButtonElement(menuPanelElement, ownerDocument, 'import-topic-button', IMPORT_TOPIC_BUTTON_LABEL_TEXT, false, function handleImportTopicClick() {
    if (typeof callbacksToUse.onUserChoseImportTopic === 'function') callbacksToUse.onUserChoseImportTopic()
  })
  const exportTopicTemplateListener = appendButtonElement(menuPanelElement, ownerDocument, 'export-topic-template-button', EXPORT_TOPIC_TEMPLATE_BUTTON_LABEL_TEXT, false, function handleExportTopicTemplateClick() {
    if (typeof callbacksToUse.onUserChoseExportTopicTemplate === 'function') callbacksToUse.onUserChoseExportTopicTemplate()
  })
  const removeTopicsListener = appendButtonElement(menuPanelElement, ownerDocument, 'remove-topics-button', REMOVE_TOPICS_BUTTON_LABEL_TEXT, true, function handleRemoveTopicsClick() {
    if (typeof callbacksToUse.onUserChoseRemoveTopics === 'function') callbacksToUse.onUserChoseRemoveTopics()
  })

  // --- Entry Management section ---
  appendSectionHeading(menuPanelElement, ownerDocument, SECTION_HEADING_ENTRY_MANAGEMENT_TEXT)
  const myEntriesListener = appendButtonElement(menuPanelElement, ownerDocument, 'my-entries-button', MY_ENTRIES_BUTTON_LABEL_TEXT, false, function handleMyEntriesClick() {
    if (typeof callbacksToUse.onUserChoseMyEntries === 'function') callbacksToUse.onUserChoseMyEntries()
  })
  const myGraphsListener = appendButtonElement(menuPanelElement, ownerDocument, 'my-graphs-button', MY_GRAPHS_BUTTON_LABEL_TEXT, false, function handleMyGraphsClick() {
    if (typeof callbacksToUse.onUserChoseMyGraphs === 'function') callbacksToUse.onUserChoseMyGraphs()
  })

  // --- Root buttons ---
  const exportCsvListener = appendButtonElement(menuPanelElement, ownerDocument, 'export-csv-button', EXPORT_CSV_BUTTON_LABEL_TEXT, false, function handleExportCsvClick() {
    if (typeof callbacksToUse.onUserChoseExportCsv === 'function') callbacksToUse.onUserChoseExportCsv()
  })
  const exportUserDataFileListener = appendButtonElement(menuPanelElement, ownerDocument, 'export-user-data-file-button', EXPORT_USER_DATA_FILE_BUTTON_LABEL_TEXT, false, function handleExportUserDataFileClick() {
    if (typeof callbacksToUse.onUserChoseExportUserDataFile === 'function') callbacksToUse.onUserChoseExportUserDataFile()
  })

  let driveSyncToggleListener
  if (isGoogleDriveSyncEnabled) {
    driveSyncToggleListener = appendButtonElement(menuPanelElement, ownerDocument, 'disable-google-drive-sync-button', DISABLE_GOOGLE_DRIVE_SYNC_BUTTON_LABEL_TEXT, true, function handleDisableDriveClick() {
      if (typeof callbacksToUse.onUserChoseDisableGoogleDriveSync === 'function') callbacksToUse.onUserChoseDisableGoogleDriveSync()
    })
  } else {
    driveSyncToggleListener = appendButtonElement(menuPanelElement, ownerDocument, 'enable-google-drive-sync-button', ENABLE_GOOGLE_DRIVE_SYNC_BUTTON_LABEL_TEXT, false, function handleEnableDriveClick() {
      if (typeof callbacksToUse.onUserChoseEnableGoogleDriveSync === 'function') callbacksToUse.onUserChoseEnableGoogleDriveSync()
    })
  }

  const optionsListener = appendButtonElement(menuPanelElement, ownerDocument, 'options-button', OPTIONS_BUTTON_LABEL_TEXT, false, function handleOptionsClick() {
    if (typeof callbacksToUse.onUserChoseOptions === 'function') callbacksToUse.onUserChoseOptions()
  })

  const logoutListener = appendButtonElement(menuPanelElement, ownerDocument, 'logout-button', LOGOUT_BUTTON_LABEL_TEXT, true, function handleLogoutClick() {
    if (typeof callbacksToUse.onUserChoseLogout === 'function') callbacksToUse.onUserChoseLogout()
  })

  const dividerElement = ownerDocument.createElement('div')
  dividerElement.className = 'bt-app-menu-screen-divider'
  menuPanelElement.appendChild(dividerElement)

  const privacyPolicyListener = appendButtonElement(menuPanelElement, ownerDocument, 'privacy-policy-button', PRIVACY_POLICY_BUTTON_LABEL_TEXT, false, function handlePrivacyPolicyClick() {
    if (typeof callbacksToUse.onUserChosePrivacyPolicy === 'function') callbacksToUse.onUserChosePrivacyPolicy()
  })

  const removeMenuButton = renderFloatingMenuButton(rootElement, {
    isMenuOpen: true, wasJustChanged: Boolean(applicationState && applicationState.menuWasJustOpened)
  }, {
    onTapped() {
      if (typeof callbacksToUse.onUserRequestedClose === 'function') callbacksToUse.onUserRequestedClose()
    }
  })

  return function cleanupAppMenuScreen() {
    for (const listener of [
      newTopicListener, importTopicListener, exportTopicTemplateListener, removeTopicsListener,
      myEntriesListener, myGraphsListener, exportCsvListener, exportUserDataFileListener,
      driveSyncToggleListener, optionsListener, logoutListener, privacyPolicyListener
    ]) {
      listener.buttonElement.removeEventListener('click', listener.onClickHandler)
    }
    removeMenuButton()
    rootElement.replaceChildren()
  }
}
