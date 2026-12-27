// Calls repaintKeys when picture keys may look different: another size, other
// colors (set on the page's root element, or the phone's light or dark mode), or
// another keyboard setting. A picture does not follow the page's colors by itself.
// Keys that have left the page are forgotten on their own.
// Returns a function that stops it.

import { subscribeToSecureKeyboardSettings } from './secureKeyboardSettingsState.js'

const watchedKeys = new Map()
let isWatchingPage = false

function repaintAllKeys() {
  for (const [containerElement, watchedKey] of [...watchedKeys]) {
    if (containerElement.isConnected) {
      watchedKey.wasOnPage = true
      watchedKey.repaintKeys()
    } else if (watchedKey.wasOnPage) watchedKeys.delete(containerElement)
  }
}

function startWatchingPage(ownerDocument) {
  isWatchingPage = true
  const pageWindow = ownerDocument.defaultView
  new pageWindow.MutationObserver(repaintAllKeys).observe(ownerDocument.documentElement, { attributes: true })
  pageWindow.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', repaintAllKeys)
  pageWindow.addEventListener('resize', repaintAllKeys)
  subscribeToSecureKeyboardSettings(repaintAllKeys)
}

export function repaintKeysWhenLooksChange(containerElement, repaintKeys) {
  if (!isWatchingPage) startWatchingPage(containerElement.ownerDocument)
  const watchedKey = { repaintKeys, wasOnPage: containerElement.isConnected }
  watchedKeys.set(containerElement, watchedKey)
  // Also tells when the keys first get a size: then they are on the page.
  const { ResizeObserver } = containerElement.ownerDocument.defaultView
  const sizeObserver = ResizeObserver ? new ResizeObserver(function repaintAtNewSize() {
    if (!containerElement.isConnected) return
    watchedKeys.set(containerElement, watchedKey)
    watchedKey.wasOnPage = true
    repaintKeys()
  }) : null
  sizeObserver?.observe(containerElement)
  return function stopRepainting() {
    watchedKeys.delete(containerElement)
    sizeObserver?.disconnect()
  }
}
