// Renders the post-login Home screen. Mirrors v1 HomeScreen.vue: a vertical
// scrollable list of bouncing-bubble buttons, one per root topic. Tapping a
// bubble emits onTopicBubbleTapped(topic). Empty state shows the v1
// instructional text verbatim.
//
// Signature: renderHomeScreen(rootElement, applicationState, eventCallbacks).
//   applicationState: { rootTopics: TrackedPropertyDefinition[] }
//   eventCallbacks:   {
//     onTopicBubbleTapped?: (topic) => void,
//     onAppMenuOpenRequested?: () => void
//   }

import { renderBouncingBubble } from '../../widgets/bouncingBubble/renderBouncingBubble.js'
import { installAutoHidingScrollbarBehaviorOnElement } from '../../scrollbar/installAutoHidingScrollbarBehaviorOnElement.js'
import { renderConfirmationOverlay } from '../../widgets/confirmationOverlay/renderConfirmationOverlay.js'
import { getDeviceSpecificUserSettings } from '../../../persistence/getDeviceSpecificUserSettings.js'
import { saveDeviceSpecificUserSettings } from '../../../persistence/saveDeviceSpecificUserSettings.js'
import { renderUnsavedDataWarningBar } from '../../widgets/unsavedDataWarningBar/renderUnsavedDataWarningBar.js'
import { getGoogleDriveBackupStatus, subscribeToGoogleDriveBackupStatus } from '../../../googleDrive/googleDriveBackupStatusState.js'
import { renderCycleHomeWidget } from '../../widgets/cycleHomeWidget/renderCycleHomeWidget.js'

const EMPTY_STATE_LINE_ONE_TEXT = 'To add ENTRIES, first create TOPICS.'
const EMPTY_STATE_LINE_TWO_TEXT = 'You can export and import TOPIC configuration strings!'
const EMPTY_STATE_LINE_THREE_TEXT = 'Open menu with the top left button to access features.'
const TOPIC_BUBBLE_SIZE_PX = 160

// v1 App.vue:1207 verbatim message for the first-visit Drive backup prompt.
export const FIRST_VISIT_GOOGLE_DRIVE_BACKUP_PROMPT_MESSAGE_TEXT = "Would you like to configure automatic backup of your encrypted data to Google Drive? It's the suggested method of using this app, and data remains completely secure and encrypted with your passcode - Google can never read your data."

export function renderHomeScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-home-screen-shell')

  const rootTopicList = Array.isArray(applicationState?.rootTopics)
    ? applicationState.rootTopics
    : []

  // Top region (mirrors v1 App.vue:1047-1060): a logo button on the left
  // that opens the AppMenu, plus the persistent UnsavedDataWarningBar
  // status pill on the right showing Drive-sync / export status.
  const topBarRegionElement = ownerDocument.createElement('div')
  topBarRegionElement.className = 'bt-home-screen-top-bar-region'
  rootElement.appendChild(topBarRegionElement)

  const logoMenuButtonElement = ownerDocument.createElement('button')
  logoMenuButtonElement.type = 'button'
  logoMenuButtonElement.className = 'bt-home-screen-logo-menu-button'
  logoMenuButtonElement.setAttribute('aria-label', 'Body Tracker — open menu')
  logoMenuButtonElement.innerHTML =
    '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<circle cx="24" cy="24" r="22" fill="#764ba2" />' +
    '<text x="24" y="26" text-anchor="middle" dominant-baseline="middle" fill="white" font-size="16" font-weight="bold" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif">BT</text>' +
    '</svg>'
  topBarRegionElement.appendChild(logoMenuButtonElement)
  function handleLogoMenuButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onAppMenuOpenRequested === 'function') {
      eventCallbacks.onAppMenuOpenRequested()
    }
  }
  logoMenuButtonElement.addEventListener('click', handleLogoMenuButtonClick)

  const unsavedDataWarningBarHostElement = ownerDocument.createElement('div')
  unsavedDataWarningBarHostElement.className = 'bt-home-screen-unsaved-warning-bar-host'
  topBarRegionElement.appendChild(unsavedDataWarningBarHostElement)
  // Rendered again after every automatic backup attempt. The bar renders
  // asynchronously, so only the latest render is put on screen.
  let latestStatusBarRenderNumber = 0
  async function refreshStatusBar() {
    const thisRenderNumber = ++latestStatusBarRenderNumber
    const statusBarHolderElement = ownerDocument.createElement('div')
    await renderUnsavedDataWarningBar(statusBarHolderElement, {
      userData: applicationState ? applicationState.userData : null,
      googleDriveSyncEnabled: !!(
        applicationState &&
        applicationState.deviceSpecificSettings &&
        applicationState.deviceSpecificSettings.googleDriveSyncEnabled
      ),
      googleDriveBackupStatus: getGoogleDriveBackupStatus()
    }, {
      onBackupProblemTapped() {
        if (eventCallbacks && typeof eventCallbacks.onUserChoseToConfigureGoogleDriveBackup === 'function') {
          eventCallbacks.onUserChoseToConfigureGoogleDriveBackup()
        }
      }
    })
    if (thisRenderNumber !== latestStatusBarRenderNumber) return
    unsavedDataWarningBarHostElement.replaceChildren(...statusBarHolderElement.childNodes)
  }
  refreshStatusBar()
  const unsubscribeFromBackupStatus = subscribeToGoogleDriveBackupStatus(refreshStatusBar)

  const bubbleListContainer = ownerDocument.createElement('div')
  bubbleListContainer.className = 'bt-home-screen-topic-bubble-list'
  rootElement.appendChild(bubbleListContainer)

  const perBubbleCleanupCallbacks = []

  // ☾ycle widgets (locked home design): one per cycle, spanning both
  // bubble columns, placed before the topic bubbles.
  const cycleWidgetList = Array.isArray(applicationState?.cycleWidgets)
    ? applicationState.cycleWidgets
    : []
  for (const oneCycleWidget of cycleWidgetList) {
    const cycleWidgetHostElement = ownerDocument.createElement('div')
    cycleWidgetHostElement.className = 'bt-home-screen-cycle-widget-host'
    bubbleListContainer.appendChild(cycleWidgetHostElement)
    perBubbleCleanupCallbacks.push(renderCycleHomeWidget(cycleWidgetHostElement, oneCycleWidget, {
      onSettingsRequested(requestedCycle) {
        if (eventCallbacks && typeof eventCallbacks.onCycleSettingsRequested === 'function') {
          eventCallbacks.onCycleSettingsRequested(requestedCycle)
        }
      },
      onOverviewRequested(requestedCycle) {
        if (eventCallbacks && typeof eventCallbacks.onCycleOverviewRequested === 'function') {
          eventCallbacks.onCycleOverviewRequested(requestedCycle)
        }
      },
      onSetupRequested(requestedCycle) {
        if (eventCallbacks && typeof eventCallbacks.onCycleSetupRequested === 'function') {
          eventCallbacks.onCycleSetupRequested(requestedCycle)
        }
      },
      onNewSymptomsRequested(requestedCycle) {
        if (eventCallbacks && typeof eventCallbacks.onNewSymptomsRequested === 'function') {
          eventCallbacks.onNewSymptomsRequested(requestedCycle)
        }
      }
    }))
  }

  if (rootTopicList.length === 0 && cycleWidgetList.length === 0) {
    const emptyStateBox = ownerDocument.createElement('div')
    emptyStateBox.className = 'bt-home-screen-empty-state'
    for (const lineText of [
      EMPTY_STATE_LINE_ONE_TEXT,
      EMPTY_STATE_LINE_TWO_TEXT,
      EMPTY_STATE_LINE_THREE_TEXT
    ]) {
      const lineParagraph = ownerDocument.createElement('p')
      lineParagraph.className = 'bt-home-screen-empty-state-line'
      lineParagraph.textContent = lineText
      emptyStateBox.appendChild(lineParagraph)
    }
    bubbleListContainer.appendChild(emptyStateBox)
  } else {
    for (const rootTopic of rootTopicList) {
      const bubbleHostElement = ownerDocument.createElement('div')
      bubbleHostElement.className = 'bt-home-screen-topic-bubble-item'
      bubbleListContainer.appendChild(bubbleHostElement)
      const cleanupBubble = renderBouncingBubble(
        bubbleHostElement,
        {
          greetingText: rootTopic.name,
          useCompactLayout: true,
          bubbleSizePx: TOPIC_BUBBLE_SIZE_PX,
          lockVerticalDrag: true,
          bubbleColorHex: rootTopic.color?.hex
        },
        {
          onBubbleTapped: () => {
            if (eventCallbacks && typeof eventCallbacks.onTopicBubbleTapped === 'function') {
              eventCallbacks.onTopicBubbleTapped(rootTopic)
            }
          }
        }
      )
      perBubbleCleanupCallbacks.push(cleanupBubble)
    }
  }

  let cleanupScrollbar = null
  try {
    cleanupScrollbar = installAutoHidingScrollbarBehaviorOnElement(bubbleListContainer)
  } catch (scrollbarInstallError) {
    void scrollbarInstallError
    cleanupScrollbar = null
  }

  // First-visit Google Drive backup prompt (mirrors v1 App.vue:935-946).
  // Show the overlay if device settings have newUserVisitedHome=false AND
  // Drive sync is not yet enabled. Mark visited regardless of choice so
  // the prompt only appears once.
  let cleanupFirstVisitDriveBackupPrompt = null
  function dismissFirstVisitDriveBackupPromptIfMounted() {
    if (typeof cleanupFirstVisitDriveBackupPrompt === 'function') {
      cleanupFirstVisitDriveBackupPrompt()
      cleanupFirstVisitDriveBackupPrompt = null
    }
  }
  async function showFirstVisitGoogleDriveBackupPromptIfApplicable() {
    const persistedDeviceSettings = await getDeviceSpecificUserSettings()
    if (!persistedDeviceSettings) return
    if (persistedDeviceSettings.newUserVisitedHome) return
    if (persistedDeviceSettings.googleDriveSyncEnabled) return
    cleanupFirstVisitDriveBackupPrompt = renderConfirmationOverlay(
      rootElement,
      { message: FIRST_VISIT_GOOGLE_DRIVE_BACKUP_PROMPT_MESSAGE_TEXT, positive: true },
      {
        onConfirmed() {
          dismissFirstVisitDriveBackupPromptIfMounted()
          if (eventCallbacks && typeof eventCallbacks.onUserChoseToConfigureGoogleDriveBackup === 'function') {
            eventCallbacks.onUserChoseToConfigureGoogleDriveBackup()
          }
        },
        onCancelled() {
          dismissFirstVisitDriveBackupPromptIfMounted()
        }
      }
    )
    const updatedSettingsToPersist = { ...persistedDeviceSettings, newUserVisitedHome: true }
    await saveDeviceSpecificUserSettings(updatedSettingsToPersist)
  }
  showFirstVisitGoogleDriveBackupPromptIfApplicable()

  return function cleanupHomeScreen() {
    unsubscribeFromBackupStatus()
    logoMenuButtonElement.removeEventListener('click', handleLogoMenuButtonClick)
    dismissFirstVisitDriveBackupPromptIfMounted()
    for (const cleanupBubble of perBubbleCleanupCallbacks) {
      try { cleanupBubble() } catch (perBubbleCleanupError) { void perBubbleCleanupError }
    }
    if (typeof cleanupScrollbar === 'function') {
      try { cleanupScrollbar() } catch (scrollbarCleanupError) { void scrollbarCleanupError }
    }
    rootElement.classList.remove('bt-home-screen-shell')
    rootElement.replaceChildren()
  }
}
