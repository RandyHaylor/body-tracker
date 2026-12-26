// True when the app is running as an installed PWA: either the standard
// display-mode media query matches, or iOS Safari's navigator.standalone is set.

export function detectStandaloneDisplayMode() {
  if (typeof window === 'undefined') {
    return false
  }
  if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) {
    return true
  }
  if (typeof navigator !== 'undefined' && navigator.standalone === true) {
    return true
  }
  return false
}
