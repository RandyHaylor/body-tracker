// Port of v1 InstallPromptButton.vue detectIosSafari(). iOS Safari never fires
// beforeinstallprompt, so without this branch iOS users have no on-screen path
// to install. Returns true only when on iOS AND not already running standalone.

export function detectIosSafariRequiringManualInstallHint() {
  if (typeof navigator === 'undefined') {
    return false
  }
  const userAgent = navigator.userAgent || ''
  const isIos = /iPad|iPhone|iPod/.test(userAgent)
  // v1 reads navigator.standalone presence + falsy value to mean "iOS Safari
  // tab, not yet installed". Mirror that exactly.
  const isIosSafariTabNotStandalone =
    'standalone' in navigator && !navigator.standalone
  return isIos && isIosSafariTabNotStandalone
}
