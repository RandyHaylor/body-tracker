// Renders the first-launch landing screen. Mirrors v1's IntroScreen.vue:
// shows the "Body Tracker" title and a single "Get Tracking" BouncingBubble
// affordance that funnels the user into the existing-user login path. In a
// browser it also says "(use on web)", in the installed app it does not.
//
// New users start there too, with "New Local User".

import { detectStandaloneDisplayMode } from '../../../pwa/detectStandaloneDisplayMode.js'
import { renderBouncingBubble } from '../../widgets/bouncingBubble/renderBouncingBubble.js'
import { renderInstallPromptButton } from '../../widgets/installPromptButton/renderInstallPromptButton.js'

const SCREEN_TITLE_TEXT = 'Body Tracker'
const GET_TRACKING_GREETING_TEXT = 'Get Tracking'
const NOT_INSTALLED_TEXT = '(use on web)'
const GET_TRACKING_BUBBLE_SIZE_PX = 160
const GET_TRACKING_BUBBLE_COLOR = 'var(--color-accent)'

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
      smallText: detectStandaloneDisplayMode() ? undefined : NOT_INSTALLED_TEXT,
      useCompactLayout: true,
      bubbleSizePx: GET_TRACKING_BUBBLE_SIZE_PX,
      bubbleColorHex: GET_TRACKING_BUBBLE_COLOR
    },
    {
      onBubblePopped: function handleGetTrackingBubblePopped() {
        if (eventCallbacks && typeof eventCallbacks.onUserChoseExistingUserPath === 'function') {
          eventCallbacks.onUserChoseExistingUserPath()
        }
      }
    }
  )

  const installPromptButtonHost = ownerDocument.createElement('div')
  installPromptButtonHost.className = 'bt-intro-screen-install-prompt-button-host'
  screenContainer.appendChild(installPromptButtonHost)

  const cleanupInstallPromptButton = renderInstallPromptButton(
    installPromptButtonHost,
    { isOnSplashScreen: true },
    {}
  )

  return function cleanupIntroScreen() {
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
