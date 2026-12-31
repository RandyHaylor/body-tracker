// Google's access lasts about an hour, and its window opens only after a tap. So any tap
// in the open app renews it, if that is needed and the setting is on (user, 2026-12-30;
// see renewGoogleSignInDuringTap.js). Then the app looks whether the file on Google Drive
// has changed. Not by the keys of the app's keyboard: the window would interrupt typing.
//   applicationState.renewGoogleSignIn: set by routeToNamedScreen.js
// It listens at the window, so what was tapped does its own work first.

// The overlay opens the window itself, and whoever taps the switch may be turning this off.
const NOT_FOR_TAPS_ON = '.secure-keyboard-host-at-bottom, .bt-sign-in-again-overlay, .bt-app-options-reconnect-switch'

export function renewGoogleSignInAtEveryTap(pageWindow, applicationState) {
  // Before anything else hears of the tap.
  function countTap() { applicationState.tapNumber = (applicationState.tapNumber ?? 0) + 1 }
  function handleTap(tapEvent) {
    if (!applicationState.userData || applicationState.currentScreenName === 'lock') return
    if (tapEvent.target.closest?.(NOT_FOR_TAPS_ON)) return
    applicationState.renewGoogleSignIn?.()
  }
  pageWindow.addEventListener('click', countTap, true)
  pageWindow.addEventListener('click', handleTap)
  return function stopRenewing() {
    pageWindow.removeEventListener('click', countTap, true)
    pageWindow.removeEventListener('click', handleTap)
  }
}
