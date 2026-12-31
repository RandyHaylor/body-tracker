// The start of everything: the app where it is installed, else the page that says how to
// install it. Old browsers must be able to read this file and all it imports (see README.md).

import { startAppIfInstalled } from './startAppIfInstalled.js'

const reloadPage = () => location.reload()

startAppIfInstalled(document.body, {
  loadApp: () => import('../app/bootApplication.js'),
  checkBrowser: () => import('./needsCurrentBrowser.js'),
  showAppStyle: () => import('../options/applyAppearance.js').then((loadedFile) => loadedFile.applyAppearance(document, null)),
  offerUpdate: () => import('../pwa/offerAppUpdateWhenAvailable.js')
    .then((loadedFile) => loadedFile.offerAppUpdateWhenAvailable(document.body, reloadPage)),
  registerServiceWorker: () => import('../pwa/registerServiceWorkerOnWindowLoad.js')
    .then((loadedFile) => loadedFile.registerServiceWorkerOnWindowLoad()),
  reloadPage
})
