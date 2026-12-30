// Render the PWA install entry point. Mirrors v1 InstallPromptButton.vue:
//   - once the browser says the app can be installed (often after this is
//     shown), an "Install App" button
//   - else if the user is on iOS Safari (non-standalone), a manual hint
//     explaining how to add to home screen via the Share button
//   - otherwise nothing
// On the splash screen (applicationState.isOnSplashScreen) it comes with the list
// of renderInstallList, which has the steps for iOS Safari too.
// Both warn that the installed app can start empty: on iPhones it does not
// share the data of the browser. The button asks before installing.
//
// onInstallPromptAccepted fires after we trigger the native prompt; v1 does
// not distinguish accepted vs dismissed (it does not await userChoice).

import { isApplicationCurrentlyInstallable } from '../../../pwa/captureBeforeInstallPromptEvent.js'
import { triggerNativeInstallPrompt } from '../../../pwa/triggerNativeInstallPrompt.js'
import { detectIosSafariRequiringManualInstallHint } from '../../../pwa/detectIosSafariRequiringManualInstallHint.js'
import { renderConfirmationOverlay } from '../confirmationOverlay/renderConfirmationOverlay.js'
import { renderInstallList } from './renderInstallList.js'

const DATA_WARNING_TEXT = 'Have you already used Body Tracker in this browser? First save a data file or turn on Google Drive sync, both in the app menu. The installed app can start empty, and that is how you get your data back.'

export function renderInstallPromptButton(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const callbacksToUse = eventCallbacks || {}
  const isOnSplashScreen = Boolean(applicationState && applicationState.isOnSplashScreen)
  let removeWarning = null

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    containerElement.appendChild(createdElement)
    return createdElement
  }

  function closeWarning() {
    if (removeWarning) removeWarning()
    removeWarning = null
  }

  function warnThenInstall() {
    closeWarning()
    removeWarning = renderConfirmationOverlay(ownerDocument.body, { message: DATA_WARNING_TEXT + ' Install now?', positive: true }, {
      onConfirmed() {
        closeWarning()
        triggerNativeInstallPrompt()
        renderInstallOption()
        if (typeof callbacksToUse.onInstallPromptAccepted === 'function') callbacksToUse.onInstallPromptAccepted()
      },
      onCancelled: closeWarning
    })
  }

  function renderInstallOption() {
    rootElement.replaceChildren()
    if (isApplicationCurrentlyInstallable()) {
      if (isOnSplashScreen) renderInstallList(rootElement, { isInstalledByHand: false })
      const installButtonElement = appendElement(rootElement, 'button', 'bt-install-prompt-button-install-button', 'Install App')
      installButtonElement.type = 'button'
      installButtonElement.addEventListener('click', warnThenInstall)
    } else if (detectIosSafariRequiringManualInstallHint() && isOnSplashScreen) {
      renderInstallList(rootElement, { isInstalledByHand: true })
    } else if (detectIosSafariRequiringManualInstallHint()) {
      const iosHintContainer = appendElement(rootElement, 'div', 'bt-install-prompt-button-ios-hint')
      appendElement(iosHintContainer, 'p', 'bt-install-prompt-button-ios-hint-step', 'To install, tap the Share button')
      appendElement(iosHintContainer, 'p', 'bt-install-prompt-button-ios-hint-step', 'then tap "Add to Home Screen"')
      appendElement(iosHintContainer, 'p', 'bt-install-prompt-button-ios-hint-warning', DATA_WARNING_TEXT)
    }
  }

  renderInstallOption()
  // captureBeforeInstallPromptEvent.js, loaded before, has handled it by then.
  window.addEventListener('beforeinstallprompt', renderInstallOption)

  return function cleanupInstallPromptButton() {
    window.removeEventListener('beforeinstallprompt', renderInstallOption)
    closeWarning()
    rootElement.replaceChildren()
  }
}
