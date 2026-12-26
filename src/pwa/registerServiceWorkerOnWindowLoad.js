// Port of v1 src/main.ts:8-12. Production-only registration on window load.
// Production is detected at runtime via hostname (no Vite import.meta.env in vanilla JS).

export function registerServiceWorkerOnWindowLoad() {
  if (!('serviceWorker' in navigator)) {
    return
  }
  const hostname = window.location.hostname
  const isProduction = hostname !== 'localhost' && hostname !== '127.0.0.1'
  if (!isProduction) {
    return
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js')
  })
}
