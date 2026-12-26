// Port of v1 useInstallPrompt.ts triggerInstall(). Fire-and-forget: v1 does NOT
// await event.userChoice, so accepted vs dismissed is not distinguished. The
// button hides either way because installable state is reset.

import {
  getCapturedBeforeInstallPromptEvent,
  clearCapturedBeforeInstallPromptEvent
} from './captureBeforeInstallPromptEvent.js'

export function triggerNativeInstallPrompt() {
  const event = getCapturedBeforeInstallPromptEvent()
  if (event) {
    event.prompt()
    clearCapturedBeforeInstallPromptEvent()
  }
}
