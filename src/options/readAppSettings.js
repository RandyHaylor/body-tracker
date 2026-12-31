// The app settings that belong to the data and travel with it to the user's other
// devices: temperature unit, style, light or dark, and colors. All other settings stay on
// each device.
//   maybeSettings: any object; for example the settings in the user data, or a change
//                  made in "App settings"
// Returns those of them it has. One with a value that this version of the app doesn't
// know is left out.

import appOptions from './appOptions.json' with { type: 'json' }

const HEX_COLOR_PATTERN = /^#[\da-f]{6}$/i
const checkWhetherIsColor = (value) => typeof value === 'string' && HEX_COLOR_PATTERN.test(value)

const VALUE_CHECKS = {
  temperatureUnit: (value) => appOptions.temperatureUnit.choices.includes(value),
  appStyleId: (value) => appOptions.appStyles.some(({ id }) => id === value),
  colorMode: (value) => appOptions.colorMode.choices.some(({ id }) => id === value),
  colorPaletteId: (value) => value === 'custom' || appOptions.colorPalettes.some(({ id }) => id === value),
  customColors: (value) => checkWhetherIsColor(value?.primary) && checkWhetherIsColor(value?.secondary)
}

export function readAppSettings(maybeSettings) {
  return Object.fromEntries(Object.entries(VALUE_CHECKS)
    .filter(([settingName, checkValue]) => checkValue(maybeSettings?.[settingName]))
    .map(([settingName]) => [settingName, maybeSettings[settingName]]))
}
