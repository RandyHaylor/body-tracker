// 37 entered in °C and shown in °F: '98.6 °F'

import { convertTemperature } from './convertTemperature.js'

export function formatTemperature(temperature, enteredUnit, shownUnit) {
  return convertTemperature(temperature, enteredUnit, shownUnit) + ' °' + shownUnit
}
