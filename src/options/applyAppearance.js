// Puts the chosen style, mode and colors on the page (see appOptions.json). The browser
// itself picks the light or the dark value of each light-dark() color, so with
// 'system' the app follows the device at once, without any code.

import appOptions from './appOptions.json' with { type: 'json' }
import { buildAccentColors } from './buildAccentColors.js'
import { checkWhetherLightModeIsSupported } from './checkWhetherLightModeIsSupported.js'
import { readShownAppStyle } from './readShownAppStyle.js'

const COLOR_SCHEMES = { system: 'light dark', light: 'light', dark: 'dark' }

function findPickedColors({ colorPaletteId, customColors }) {
  if (colorPaletteId === 'custom' && customColors) return customColors
  return appOptions.colorPalettes.find((onePalette) => onePalette.id === colorPaletteId) || appOptions.colorPalettes[0]
}

export function applyAppearance(ownerDocument, deviceSpecificSettings) {
  const settings = deviceSpecificSettings || {}
  const pageStyle = ownerDocument.documentElement.style
  const shownStyle = readShownAppStyle(settings)
  if (shownStyle.id === 'basic') delete ownerDocument.documentElement.dataset.appStyle
  else ownerDocument.documentElement.dataset.appStyle = shownStyle.id
  const { light, dark } = buildAccentColors(shownStyle.ownColors || findPickedColors(settings))
  const lightModeIsSupported = checkWhetherLightModeIsSupported()
  for (const colorName of Object.keys(dark)) {
    pageStyle.setProperty(colorName, lightModeIsSupported ? 'light-dark(' + light[colorName] + ', ' + dark[colorName] + ')' : dark[colorName])
  }
  if (!lightModeIsSupported) return
  const colorMode = COLOR_SCHEMES[settings.colorMode] ? settings.colorMode : 'system'
  pageStyle.setProperty('color-scheme', COLOR_SCHEMES[colorMode])
  // The browser's own bar: one color for a light device, one for a dark one.
  for (const barElement of ownerDocument.querySelectorAll('meta[name="theme-color"]')) {
    const deviceMode = barElement.getAttribute('media').includes('light') ? 'light' : 'dark'
    barElement.setAttribute('content', shownStyle.background[colorMode === 'system' ? deviceMode : colorMode])
  }
}
