// Renders the first-launch landing screen. Mirrors v1's IntroScreen.vue:
// shows the "Body Tracker" title and a single "Get Tracking" BouncingBubble
// affordance that funnels the user into the existing-user login path.
//
// v1 also defines an unused `new-user` emit; we expose
// onUserChoseNewUserPath in the event-callbacks contract so a future caller
// can wire it without breaking this view, but the screen itself currently
// only invokes onUserChoseExistingUserPath (when the bubble is popped).

import { renderBouncingBubble } from '../../widgets/bouncingBubble/renderBouncingBubble.js'
import { renderInstallPromptButton } from '../../widgets/installPromptButton/renderInstallPromptButton.js'
import { renderOverwriteExistingLocalUserDataWarningOverlay } from '../../widgets/overwriteWarningOverlay/renderOverwriteExistingLocalUserDataWarningOverlay.js'
import { checkWhetherLocalEncryptedUserDataExists } from '../../../persistence/checkWhetherLocalEncryptedUserDataExists.js'

const SCREEN_TITLE_TEXT = 'Body Tracker'
const GET_TRACKING_GREETING_TEXT = 'Get Tracking'
const GET_TRACKING_BUBBLE_SIZE_PX = 160
// App accent purple (--color-accent in src/styles/main.css).
const GET_TRACKING_BUBBLE_COLOR_HEX = '#764ba2'

export function renderIntroScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-intro-screen-shell')

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-intro-screen-container'
  rootElement.appendChild(screenContainer)

  const titleHeading = ownerDocument.createElement('h1')
  titleHeading.className = 'bt-intro-screen-title'
  titleHeading.textContent = SCREEN_TITLE_TEXT
  screenContainer.appendChild(titleHeading)

  const bubblesContainer = ownerDocument.createElement('div')
  bubblesContainer.className = 'bt-intro-screen-bubbles'
  screenContainer.appendChild(bubblesContainer)

  const getTrackingBubbleHost = ownerDocument.createElement('div')
  getTrackingBubbleHost.className = 'bt-intro-screen-get-tracking-bubble-host'
  bubblesContainer.appendChild(getTrackingBubbleHost)

  const cleanupGetTrackingBubble = renderBouncingBubble(
    getTrackingBubbleHost,
    {
      greetingText: GET_TRACKING_GREETING_TEXT,
      useCompactLayout: true,
      bubbleSizePx: GET_TRACKING_BUBBLE_SIZE_PX,
      bubbleColorHex: GET_TRACKING_BUBBLE_COLOR_HEX
    },
    {
      onBubblePopped: function handleGetTrackingBubblePopped() {
        if (eventCallbacks && typeof eventCallbacks.onUserChoseExistingUserPath === 'function') {
          eventCallbacks.onUserChoseExistingUserPath()
        }
      }
    }
  )

  const startFreshLinkButton = ownerDocument.createElement('button')
  startFreshLinkButton.type = 'button'
  startFreshLinkButton.className = 'bt-intro-screen-start-fresh-link'
  startFreshLinkButton.textContent = "I'm new — start fresh (no Drive backup)"
  bubblesContainer.appendChild(startFreshLinkButton)

  // Mirrors v1 App.vue:141-148 handleNewUser: check for existing local
  // user data, and if present, show the overwrite warning overlay before
  // continuing into the new-user creation flow.
  let cleanupActiveOverwriteWarningOverlay = null
  function dismissActiveOverwriteWarningOverlayIfMounted() {
    if (typeof cleanupActiveOverwriteWarningOverlay === 'function') {
      cleanupActiveOverwriteWarningOverlay()
      cleanupActiveOverwriteWarningOverlay = null
    }
  }
  async function handleStartFreshLinkClicked() {
    const localDataExists = await checkWhetherLocalEncryptedUserDataExists()
    if (!localDataExists) {
      if (eventCallbacks && typeof eventCallbacks.onUserChoseNewUserPath === 'function') {
        eventCallbacks.onUserChoseNewUserPath()
      }
      return
    }
    cleanupActiveOverwriteWarningOverlay = renderOverwriteExistingLocalUserDataWarningOverlay(rootElement, {
      onUserAcknowledgedDataLossAndConfirmedDeletion() {
        dismissActiveOverwriteWarningOverlayIfMounted()
        if (eventCallbacks && typeof eventCallbacks.onUserChoseNewUserPathAfterAcknowledgingExistingDataLoss === 'function') {
          eventCallbacks.onUserChoseNewUserPathAfterAcknowledgingExistingDataLoss()
        }
      },
      onUserCancelledDestructiveAction() {
        dismissActiveOverwriteWarningOverlayIfMounted()
      }
    })
  }
  startFreshLinkButton.addEventListener('click', handleStartFreshLinkClicked)

  const installPromptButtonHost = ownerDocument.createElement('div')
  installPromptButtonHost.className = 'bt-intro-screen-install-prompt-button-host'
  screenContainer.appendChild(installPromptButtonHost)

  const cleanupInstallPromptButton = renderInstallPromptButton(
    installPromptButtonHost,
    {},
    {}
  )

  return function cleanupIntroScreen() {
    startFreshLinkButton.removeEventListener('click', handleStartFreshLinkClicked)
    dismissActiveOverwriteWarningOverlayIfMounted()
    if (typeof cleanupGetTrackingBubble === 'function') {
      cleanupGetTrackingBubble()
    }
    if (typeof cleanupInstallPromptButton === 'function') {
      cleanupInstallPromptButton()
    }
    rootElement.classList.remove('bt-intro-screen-shell')
    rootElement.replaceChildren()
  }
}
