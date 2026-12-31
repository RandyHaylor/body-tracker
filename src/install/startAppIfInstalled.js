// Installed: starts the app. In a browser tab there is only the page that says how to
// install it (user, 2026-12-31). While developing, on localhost, where nothing can be
// installed, the app starts in the tab.
//   parts: what is loaded only when needed (startAppOrInstallPage.js)
//     loadApp(), checkBrowser(): reject with a SyntaxError if the browser is too old
//     showAppStyle(), offerUpdate(), registerServiceWorker(), reloadPage()

import { isApplicationCurrentlyInstallable } from '../pwa/captureBeforeInstallPromptEvent.js'
import { detectStandaloneDisplayMode } from '../pwa/detectStandaloneDisplayMode.js'
import { triggerNativeInstallPrompt } from '../pwa/triggerNativeInstallPrompt.js'
import { renderInstallScreen } from '../ui/views/installScreen/renderInstallScreen.js'
import { findInstallGuide } from './findInstallGuide.js'

const DEVELOPMENT_HOSTS = ['localhost', '127.0.0.1']

function readBrowserFacts() {
  const { userAgent, maxTouchPoints = 0, userAgentData } = navigator
  const brands = userAgentData && userAgentData.brands ? userAgentData.brands : []
  return { userAgent, maxTouchPoints, brandNames: brands.map((oneBrand) => oneBrand.brand) }
}

async function checkWhetherBrowserIsTooOld(checkBrowser) {
  try {
    await checkBrowser()
    return false
  } catch (loadError) {
    // Anything else, such as no connection, says nothing about the browser.
    return loadError instanceof SyntaxError
  }
}

export async function startAppIfInstalled(rootElement, { loadApp, checkBrowser, showAppStyle, offerUpdate, registerServiceWorker, reloadPage, hostName = location.hostname }) {
  let appIsStarted = false
  const browserFacts = readBrowserFacts()
  const pageState = {
    pageAddress: location.origin + location.pathname.replace(/index\.html$/, ''),
    installGuide: findInstallGuide(browserFacts),
    problemName: null, isInstallable: false, isInstalled: false
  }

  const pageCallbacks = {
    onInstallRequested() {
      triggerNativeInstallPrompt()
      showPage({ isInstallable: false })
    },
    onTryAgainRequested: reloadPage
  }
  function showPage(changedState) {
    if (appIsStarted && !changedState.problemName) return
    Object.assign(pageState, changedState)
    renderInstallScreen(rootElement, pageState, pageCallbacks)
  }
  function showTooOld() {
    const isAppleDevice = /iPhone|iPod|iPad/.test(browserFacts.userAgent) || (/Macintosh/.test(browserFacts.userAgent) && browserFacts.maxTouchPoints > 1)
    if (!isAppleDevice) showPage({ problemName: 'browserIsTooOld' })
    else showPage({ problemName: /iPhone|iPod/.test(browserFacts.userAgent) ? 'iphoneIsTooOld' : 'ipadIsTooOld' })
  }

  async function startApp() {
    if (appIsStarted) return
    appIsStarted = true
    rootElement.replaceChildren()
    try {
      await loadApp()
    } catch (loadError) {
      if (await checkWhetherBrowserIsTooOld(checkBrowser)) showTooOld()
      else showPage({ problemName: 'loadingFailed' })
    }
  }

  if (detectStandaloneDisplayMode() || DEVELOPMENT_HOSTS.indexOf(hostName) !== -1) {
    await startApp()
    return
  }

  window.addEventListener('beforeinstallprompt', () => showPage({ isInstallable: true }))
  window.addEventListener('appinstalled', () => showPage({ isInstalled: true }))
  // On a computer, Chrome can turn this tab into the window of the installed app.
  const standaloneQuery = window.matchMedia ? window.matchMedia('(display-mode: standalone)') : null
  if (standaloneQuery && standaloneQuery.addEventListener) {
    standaloneQuery.addEventListener('change', (changeEvent) => { if (changeEvent.matches) startApp() })
  }

  if (await checkWhetherBrowserIsTooOld(checkBrowser)) {
    showTooOld()
    return
  }
  // It is only the look: without it the page works too.
  await showAppStyle().catch(() => {})
  showPage({ isInstallable: isApplicationCurrentlyInstallable() })
  // Stored from before: without this, the page would never change here again. Else the
  // browser stores the app now, so the installed one opens offline from the start.
  if (navigator.serviceWorker && navigator.serviceWorker.controller) offerUpdate().catch(() => {})
  else registerServiceWorker().catch(() => {})
}
