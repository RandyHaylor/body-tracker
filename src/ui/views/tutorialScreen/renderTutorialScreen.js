// New-user tutorial screen. Mirrors v1 src/App.vue:128-134 + lines 969-975:
// shows ONE BouncingBubble at a time with a sequence of greeting messages.
// Tapping the bubble advances through the messages; after the final pop
// (or clicking Skip) we invoke onUserChoseToContinueToFirstTopicSetup so
// the host can route the user into the first-topic-setup flow with the
// Migraine example template pre-loaded (per v1 handleBubblePopped /
// handleSkipTutorial in App.vue:390-407).

import { renderBouncingBubble } from '../../widgets/bouncingBubble/renderBouncingBubble.js'

export const TUTORIAL_GREETING_MESSAGES_VERBATIM_FROM_V1 = [
  'Hello',
  'You can track TOPICS by making ENTRIES for them!',
  'TOPICS can be configured so ENTRIES indicate a start, update, or end to an ongoing situation.',
  'TOPICS have one or more DETAILS attached to provide information.',
  "Continue to set up your first TOPIC and it's DETAILS!"
]

const SKIP_BUTTON_LABEL_TEXT = 'Skip'
const TUTORIAL_BUBBLE_SIZE_PX = 260
// App accent purple (--color-accent in src/styles/main.css).
const TUTORIAL_BUBBLE_COLOR_HEX = '#764ba2'

export function renderTutorialScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-tutorial-screen-shell')

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-tutorial-screen-container'
  rootElement.appendChild(screenContainer)

  const bubbleHostElement = ownerDocument.createElement('div')
  bubbleHostElement.className = 'bt-tutorial-screen-bubble-host'
  screenContainer.appendChild(bubbleHostElement)

  const fixedActionBarRegionElement = ownerDocument.createElement('div')
  fixedActionBarRegionElement.className = 'bt-tutorial-screen-fixed-action-bar-region bt-fixed-bottom-action-bar'
  rootElement.appendChild(fixedActionBarRegionElement)

  const skipButtonElement = ownerDocument.createElement('button')
  skipButtonElement.type = 'button'
  skipButtonElement.className = 'bt-tutorial-screen-skip-button bt-themed-back-button'
  skipButtonElement.textContent = SKIP_BUTTON_LABEL_TEXT
  fixedActionBarRegionElement.appendChild(skipButtonElement)

  let currentTutorialMessageIndex = 0
  let cleanupCurrentBubbleInstance = null

  function dismissCurrentBubbleIfMounted() {
    if (typeof cleanupCurrentBubbleInstance === 'function') {
      cleanupCurrentBubbleInstance()
      cleanupCurrentBubbleInstance = null
    }
  }

  function fireContinueToFirstTopicSetupCallback() {
    if (eventCallbacks && typeof eventCallbacks.onUserChoseToContinueToFirstTopicSetup === 'function') {
      eventCallbacks.onUserChoseToContinueToFirstTopicSetup()
    }
  }

  function renderBubbleForCurrentMessage() {
    dismissCurrentBubbleIfMounted()
    bubbleHostElement.replaceChildren()
    const innerHostElement = ownerDocument.createElement('div')
    innerHostElement.className = 'bt-tutorial-screen-bubble-inner-host'
    bubbleHostElement.appendChild(innerHostElement)
    cleanupCurrentBubbleInstance = renderBouncingBubble(
      innerHostElement,
      {
        greetingText: TUTORIAL_GREETING_MESSAGES_VERBATIM_FROM_V1[currentTutorialMessageIndex],
        useCompactLayout: currentTutorialMessageIndex > 0,
        bubbleSizePx: TUTORIAL_BUBBLE_SIZE_PX,
        bubbleColorHex: TUTORIAL_BUBBLE_COLOR_HEX
      },
      {
        onBubblePopped: function handleBubblePopped() {
          currentTutorialMessageIndex = currentTutorialMessageIndex + 1
          if (currentTutorialMessageIndex >= TUTORIAL_GREETING_MESSAGES_VERBATIM_FROM_V1.length) {
            fireContinueToFirstTopicSetupCallback()
            return
          }
          renderBubbleForCurrentMessage()
        }
      }
    )
  }

  function handleSkipButtonClick() {
    fireContinueToFirstTopicSetupCallback()
  }
  skipButtonElement.addEventListener('click', handleSkipButtonClick)

  renderBubbleForCurrentMessage()

  return function cleanupTutorialScreen() {
    skipButtonElement.removeEventListener('click', handleSkipButtonClick)
    dismissCurrentBubbleIfMounted()
    rootElement.classList.remove('bt-tutorial-screen-shell')
    rootElement.replaceChildren()
  }
}
