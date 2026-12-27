// 'light' or 'dark': what the app looks like at this moment.

import { checkWhetherLightModeIsSupported } from './checkWhetherLightModeIsSupported.js'

export function readShownColorMode(deviceSpecificSettings) {
  if (!checkWhetherLightModeIsSupported()) return 'dark'
  const chosenMode = deviceSpecificSettings && deviceSpecificSettings.colorMode
  if (chosenMode === 'light' || chosenMode === 'dark') return chosenMode
  return globalThis.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}
