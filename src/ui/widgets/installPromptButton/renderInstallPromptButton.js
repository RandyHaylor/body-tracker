// Render the PWA install entry point. Mirrors v1 InstallPromptButton.vue:
//   - if the browser captured a beforeinstallprompt event, show the
//     "Install App" button
//   - else if the user is on iOS Safari (non-standalone), show a manual
//     hint explaining how to add to home screen via the Share button
//   - otherwise render nothing
//
// onInstallPromptAccepted fires after we trigger the native prompt; v1 does
// not distinguish accepted vs dismissed (it does not await userChoice). We
// surface the same single-event semantics. onInstallPromptDismissed is
// reserved for callers that wire in the iOS-hint dismissal in the future.

import { isApplicationCurrentlyInstallable } from '../../../pwa/captureBeforeInstallPromptEvent.js'
import { triggerNativeInstallPrompt } from '../../../pwa/triggerNativeInstallPrompt.js'
import { detectIosSafariRequiringManualInstallHint } from '../../../pwa/detectIosSafariRequiringManualInstallHint.js'

export function renderInstallPromptButton(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const callbacksToUse = eventCallbacks || {}

  const applicationIsInstallable = isApplicationCurrentlyInstallable()
  const showIosManualHint = !applicationIsInstallable && detectIosSafariRequiringManualInstallHint()

  let installButtonElement = null
  let handleInstallButtonClick = null

  if (applicationIsInstallable) {
    installButtonElement = ownerDocument.createElement('button')
    installButtonElement.type = 'button'
    installButtonElement.className = 'bt-install-prompt-button-install-button'
    installButtonElement.textContent = 'Install App'
    handleInstallButtonClick = function handleInstallButtonClick() {
      triggerNativeInstallPrompt()
      if (typeof callbacksToUse.onInstallPromptAccepted === 'function') {
        callbacksToUse.onInstallPromptAccepted()
      }
    }
    installButtonElement.addEventListener('click', handleInstallButtonClick)
    rootElement.appendChild(installButtonElement)
  } else if (showIosManualHint) {
    const iosHintContainer = ownerDocument.createElement('div')
    iosHintContainer.className = 'bt-install-prompt-button-ios-hint'

    const firstStepElement = ownerDocument.createElement('p')
    firstStepElement.className = 'bt-install-prompt-button-ios-hint-step'
    firstStepElement.textContent = 'To install, tap the Share button'
    iosHintContainer.appendChild(firstStepElement)

    const secondStepElement = ownerDocument.createElement('p')
    secondStepElement.className = 'bt-install-prompt-button-ios-hint-step'
    secondStepElement.textContent = 'then tap "Add to Home Screen"'
    iosHintContainer.appendChild(secondStepElement)

    rootElement.appendChild(iosHintContainer)
  }

  return function cleanupInstallPromptButton() {
    if (installButtonElement && handleInstallButtonClick) {
      installButtonElement.removeEventListener('click', handleInstallButtonClick)
    }
    rootElement.replaceChildren()
  }
}
