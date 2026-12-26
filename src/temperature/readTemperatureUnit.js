// 'F' or 'C': the unit chosen in App settings, or the standard one.

import appOptions from '../options/appOptions.json' with { type: 'json' }

export function readTemperatureUnit(deviceSpecificSettings) {
  return (deviceSpecificSettings && deviceSpecificSettings.temperatureUnit) || appOptions.temperatureUnit.standard
}
