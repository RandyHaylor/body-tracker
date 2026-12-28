// Renders the three-region application shell: a slim collapsible top menu
// region, a scrollable main content region, and a bottom keyboard region.
// Mirrors the demo's outer shell. Returns a handle exposing each region
// element, a `replaceCurrentScreenInMainRegionWith(renderFunction)` swap
// helper, and a `destroy()` that clears the host element.

import { renderApplicationGlobalMenuBar } from '../applicationGlobalMenuBar/renderApplicationGlobalMenuBar.js'

const MAIN_CONTENT_REGION_CLASS_NAME = 'application-main-content-region'

export function renderApplicationShellWithThreeRegions(shellOptions) {
  const optionsToUse = shellOptions || {}
  const hostElement = optionsToUse.hostElement || document.body
  const onAfterDeleteLocalFilesCallback = optionsToUse.onAfterDeleteLocalFiles

  hostElement.replaceChildren()

  const topMenuRegionElement = document.createElement('header')
  topMenuRegionElement.className = 'application-top-menu-region'

  const mainContentRegionElement = document.createElement('main')
  mainContentRegionElement.className = MAIN_CONTENT_REGION_CLASS_NAME

  const bottomKeyboardRegionElement = document.createElement('footer')
  bottomKeyboardRegionElement.className = 'application-bottom-keyboard-region'

  hostElement.appendChild(topMenuRegionElement)
  hostElement.appendChild(mainContentRegionElement)
  hostElement.appendChild(bottomKeyboardRegionElement)

  const globalMenuBarHandle = renderApplicationGlobalMenuBar({
    hostElement: topMenuRegionElement,
    onAfterDeleteLocalFiles: onAfterDeleteLocalFilesCallback
  })

  function replaceCurrentScreenInMainRegionWith(renderFunctionForScreen) {
    mainContentRegionElement.replaceChildren()
    // Without the layout of the screen before.
    mainContentRegionElement.className = MAIN_CONTENT_REGION_CLASS_NAME
    if (typeof renderFunctionForScreen === 'function') {
      renderFunctionForScreen(mainContentRegionElement)
    }
  }

  let hasBeenDestroyed = false
  function destroyApplicationShell() {
    if (hasBeenDestroyed) return
    hasBeenDestroyed = true
    if (globalMenuBarHandle && typeof globalMenuBarHandle.destroy === 'function') {
      globalMenuBarHandle.destroy()
    }
    hostElement.replaceChildren()
  }

  return {
    topMenuRegionElement: topMenuRegionElement,
    mainContentRegionElement: mainContentRegionElement,
    bottomKeyboardRegionElement: bottomKeyboardRegionElement,
    replaceCurrentScreenInMainRegionWith: replaceCurrentScreenInMainRegionWith,
    destroy: destroyApplicationShell
  }
}
