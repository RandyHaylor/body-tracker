// Puts the chosen color palette on the page (see appOptions.json), or the
// standard one when none is chosen.

import appOptions from './appOptions.json' with { type: 'json' }

export function applyColorPalette(pageElement, deviceSpecificSettings) {
  const chosenPaletteId = deviceSpecificSettings && deviceSpecificSettings.colorPaletteId
  const chosenPalette = appOptions.colorPalettes.find((onePalette) => onePalette.id === chosenPaletteId) || appOptions.colorPalettes[0]
  for (const [colorName, colorValue] of Object.entries(chosenPalette.colors)) pageElement.style.setProperty(colorName, colorValue)
}
