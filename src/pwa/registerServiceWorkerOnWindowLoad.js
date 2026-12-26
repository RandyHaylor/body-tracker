// Turns on offline use (see public/service-worker.js). Not on localhost, where
// files change while developing.

async function registerServiceWorker() {
  try {
    // Relative to the page: the app may be served from a folder.
    await navigator.serviceWorker.register('./service-worker.js')
  } catch (registrationError) {
    console.warn('Offline use is not available:', registrationError)
  }
}

export function registerServiceWorkerOnWindowLoad() {
  if (!('serviceWorker' in navigator)) return
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return
  // The page may have finished loading before the app got here.
  if (document.readyState === 'complete') registerServiceWorker()
  else window.addEventListener('load', registerServiceWorker)
}
