// Google's access lasts about an hour, and its window opens only after a tap. So any tap
// in the open app renews it, if that is needed and the setting is on (user, 2026-12-30;
// see renewGoogleSignInDuringTap.js). Then the app looks whether the file on Google Drive
// has changed. Not by the keys of the app's keyboard: the window would interrupt typing.
//   applicationState.renewGoogleSignIn: set by routeToNamedScreen.js
// It listens at the window, so what was tapped does its own work first.

const KEYBOARD_SELECTOR = '.secure-keyboard-host-at-bottom'

export function renewGoogleSignInAtEveryTap(pageWindow, applicationState) {
  function handleTap(tapEvent) {
    if (!applicationState.userData || applicationState.currentScreenName === 'lock') return
    if (tapEvent.target.closest?.(KEYBOARD_SELECTOR)) return
    applicationState.renewGoogleSignIn?.()
  }
  pageWindow.addEventListener('click', handleTap)
  return function stopRenewing() { pageWindow.removeEventListener('click', handleTap) }
}
