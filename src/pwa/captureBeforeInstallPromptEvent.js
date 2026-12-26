// Port of v1 src/composables/useInstallPrompt.ts. Module-scoped singleton state:
// beforeinstallprompt fires exactly once per page load, so the captured event
// must be shared across all readers. Listener registered at module load (guarded
// for SSR/test contexts) so it is in place before the browser dispatches.

let capturedBeforeInstallPromptEvent = null
let applicationIsInstallable = false

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    // Suppress Chrome's mini-infobar; our UI owns the install entry point.
    event.preventDefault()
    capturedBeforeInstallPromptEvent = event
    applicationIsInstallable = true
  })
}

export function getCapturedBeforeInstallPromptEvent() {
  return capturedBeforeInstallPromptEvent
}

export function isApplicationCurrentlyInstallable() {
  return applicationIsInstallable
}

// Internal: used by triggerNativeInstallPrompt after firing prompt(), to mirror
// v1's reset of both refs regardless of user accept/dismiss.
export function clearCapturedBeforeInstallPromptEvent() {
  capturedBeforeInstallPromptEvent = null
  applicationIsInstallable = false
}
