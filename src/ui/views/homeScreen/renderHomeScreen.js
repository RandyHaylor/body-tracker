// Renders the post-login Home screen: a scrollable list of bouncing-bubble
// buttons, one per root topic (v1 HomeScreen.vue), then a button to add
// something to track, and the cycle in a fixed place below the list. Tapping a
// bubble emits onTopicBubbleTapped(topic).
//
// Signature: renderHomeScreen(rootElement, applicationState, eventCallbacks).
//   applicationState: { rootTopics: TrackedPropertyDefinition[],
//                       menuWasJustClosed?: boolean,
//                       lastDriveSyncTimestamp?: read again with every new status }
//   eventCallbacks:   {
//     onTopicBubbleTapped?: (topic) => void,
//     onNewTopicRequested?: () => void,
//     onDefaultTemplatesRequested?: () => void,
//     onTrackCycleRequested?: () => void, asked for when there is no cycle yet
//     onAppMenuOpenRequested?: () => void,
//     onDataStatusTapped?: () => void,
//     onGoogleSignInRequested?: () => void, the sign-in for Drive ran out
//     onSyncRequested?: () => void, a tap on the sync status: sync now
//     onBackupProblemTapped?: (backupStatus) => void, a status with something to explain or ask
//   }

import { renderBouncingBubble } from '../../widgets/bouncingBubble/renderBouncingBubble.js'
import { installAutoHidingScrollbarBehaviorOnElement } from '../../scrollbar/installAutoHidingScrollbarBehaviorOnElement.js'
import { renderConfirmationOverlay } from '../../widgets/confirmationOverlay/renderConfirmationOverlay.js'
import { getDeviceSpecificUserSettings } from '../../../persistence/getDeviceSpecificUserSettings.js'
import { saveDeviceSpecificUserSettings } from '../../../persistence/saveDeviceSpecificUserSettings.js'
import { renderUnsavedDataWarningBar } from '../../widgets/unsavedDataWarningBar/renderUnsavedDataWarningBar.js'
import { getGoogleDriveBackupStatus, subscribeToGoogleDriveBackupStatus } from '../../../googleDrive/googleDriveBackupStatusState.js'
import { renderFloatingMenuButton } from '../../widgets/floatingMenuButton/renderFloatingMenuButton.js'
import { renderCycleHomeWidget } from '../../widgets/cycleHomeWidget/renderCycleHomeWidget.js'
import { renderTrackingChoice } from '../../widgets/trackingChoice/renderTrackingChoice.js'

const STATUSES_TO_EXPLAIN = ['storage_full', 'question_waiting', 'file_of_other_version']
const ADD_BUTTON_LABEL_TEXT = 'Add something to track'
const EMPTY_STATE_LINE_ONE_TEXT = 'Log TOPICS like headaches, sleep or mood, or track your cycle.'
const EMPTY_STATE_LINE_TWO_TEXT = 'You can export and import TOPIC configuration strings!'

// v1 App.vue:1207 verbatim message for the first-visit Drive backup prompt.
export const FIRST_VISIT_GOOGLE_DRIVE_BACKUP_PROMPT_MESSAGE_TEXT = "Would you like to configure automatic backup of your encrypted data to Google Drive? It's the suggested method of using this app, and data remains completely secure and encrypted with your passcode - Google can never read your data."

export function renderHomeScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-home-screen-shell')

  const rootTopicList = Array.isArray(applicationState?.rootTopics)
    ? applicationState.rootTopics
    : []

  // Top region: the persistent UnsavedDataWarningBar status pill showing
  // Drive-sync / export status.
  const topBarRegionElement = ownerDocument.createElement('div')
  topBarRegionElement.className = 'bt-home-screen-top-bar-region'
  rootElement.appendChild(topBarRegionElement)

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
      googleDriveBackupStatus: getGoogleDriveBackupStatus(),
      lastDriveSyncTimestamp: applicationState?.lastDriveSyncTimestamp
    }, {
      onBackupProblemTapped(backupStatus) {
        if (backupStatus === 'sign_in_needed') eventCallbacks?.onGoogleSignInRequested?.()
        else if (STATUSES_TO_EXPLAIN.includes(backupStatus)) eventCallbacks?.onBackupProblemTapped?.(backupStatus)
        else eventCallbacks?.onSyncRequested?.()
      },
      onDataStatusTapped() {
        if (eventCallbacks && typeof eventCallbacks.onDataStatusTapped === 'function') eventCallbacks.onDataStatusTapped()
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

  const cycleWidgetList = Array.isArray(applicationState?.cycleWidgets)
    ? applicationState.cycleWidgets
    : []

  // With a cycle already there, only a topic can be added.
  function appendAddButton(parentElement) {
    const addButton = ownerDocument.createElement('button')
    addButton.type = 'button'
    addButton.className = 'bt-home-screen-add-button'
    const plusElement = ownerDocument.createElement('span')
    plusElement.className = 'bt-home-screen-add-button-plus'
    plusElement.textContent = '+ '
    addButton.append(plusElement, ADD_BUTTON_LABEL_TEXT)
    addButton.addEventListener('click', function addSomethingToTrack() {
      if (cycleWidgetList.length > 0) {
        eventCallbacks?.onNewTopicRequested?.()
        return
      }
      const removeTrackingChoice = renderTrackingChoice(rootElement, {
        onNewTopicChosen() { eventCallbacks?.onNewTopicRequested?.() },
        onDefaultTemplateChosen() { eventCallbacks?.onDefaultTemplatesRequested?.() },
        onCycleChosen() { eventCallbacks?.onTrackCycleRequested?.() },
        onCancelled() { removeTrackingChoice() }
      })
    })
    parentElement.appendChild(addButton)
  }

  if (rootTopicList.length === 0 && cycleWidgetList.length === 0) {
    const emptyStateBox = ownerDocument.createElement('div')
    emptyStateBox.className = 'bt-home-screen-empty-state'
    appendAddButton(emptyStateBox)
    for (const lineText of [EMPTY_STATE_LINE_ONE_TEXT, EMPTY_STATE_LINE_TWO_TEXT]) {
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
          fillsItsPlace: true,
          lockVerticalDrag: true,
          // The list of open entries opens over Home, which then stays.
          comesBackAfterPop: true,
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
    appendAddButton(bubbleListContainer)
  }

  // The cycle stays below the bubbles while they scroll. The menu button lies
  // over its bottom right corner (user, 2026-12-27).
  for (const oneCycleWidget of cycleWidgetList) {
    const cycleWidgetHostElement = ownerDocument.createElement('div')
    cycleWidgetHostElement.className = 'bt-home-screen-cycle-widget-host'
    rootElement.appendChild(cycleWidgetHostElement)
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
      onCalendarRequested(requestedCycle) {
        if (eventCallbacks && typeof eventCallbacks.onCycleCalendarRequested === 'function') {
          eventCallbacks.onCycleCalendarRequested(requestedCycle)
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

  const removeMenuButton = renderFloatingMenuButton(rootElement, {
    isMenuOpen: false, wasJustChanged: Boolean(applicationState?.menuWasJustClosed)
  }, {
    onTapped() {
      if (eventCallbacks && typeof eventCallbacks.onAppMenuOpenRequested === 'function') {
        eventCallbacks.onAppMenuOpenRequested()
      }
    }
  })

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
    removeMenuButton()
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
