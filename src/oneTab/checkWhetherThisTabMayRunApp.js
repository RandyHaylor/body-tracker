// Asked before anything else when the app opens. Resolves to true if this tab is
// the one in use now. Else it shows why not, with "Use it here", and the app must
// not start. Later, when another tab takes over, this one locks itself.
//   dropSession(): removes the unlocked data and the passcode from memory

import { applyAppearance } from '../options/applyAppearance.js'
import { getDeviceSpecificUserSettings } from '../persistence/getDeviceSpecificUserSettings.js'
import { renderOtherTabScreen } from '../ui/views/otherTabScreen/renderOtherTabScreen.js'
import { claimAppPlace } from './claimAppPlace.js'
import { lockThisTab } from './lockThisTab.js'

export async function checkWhetherThisTabMayRunApp(rootElement, { dropSession, reloadPage = () => location.reload(), waitMilliseconds }) {
  let isLocking = false
  function onPlaceLost() {
    if (isLocking) return
    isLocking = true
    lockThisTab(rootElement, { dropSession, reloadPage })
  }

  // The browser may bring a page that was left back as it was. Its place is gone.
  window.addEventListener('pageshow', (event) => { if (event.persisted) reloadPage() })

  const { appPlaceWasLost = false, changeWasRefused = false } = history.state || {}
  history.replaceState(null, '')
  const browserHasLocks = Boolean(navigator.locks)
  if (browserHasLocks && !appPlaceWasLost && await claimAppPlace({ onPlaceLost, waitMilliseconds })) return true

  applyAppearance(document, await getDeviceSpecificUserSettings())
  function showOtherTabScreen(isWaiting) {
    renderOtherTabScreen(rootElement, { browserHasLocks, placeWasLost: appPlaceWasLost, changeWasRefused, isWaiting }, {
      // Opened anew afterwards: maybe the other tab has just updated the app.
      async onUseHereRequested() {
        showOtherTabScreen(true)
        try {
          if (await claimAppPlace({ takesPlace: true, onPlaceLost })) reloadPage()
        } catch (claimError) {
          console.error('Taking the place of the other tab failed:', claimError)
          showOtherTabScreen(false)
        }
      }
    })
  }
  showOtherTabScreen(false)
  return false
}
