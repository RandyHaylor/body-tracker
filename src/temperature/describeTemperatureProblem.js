// What is wrong with a typed temperature, as a text for the user, or null.

import temperatureDefinition from './temperature.json' with { type: 'json' }

export function describeTemperatureProblem(enteredText, unit) {
  if (!enteredText) return 'Enter a temperature.'
  const [lowestTemperature, highestTemperature] = temperatureDefinition.acceptedRangeByUnit[unit]
  const temperature = Number(enteredText)
  return temperature >= lowestTemperature && temperature <= highestTemperature
    ? null
    : 'Check the temperature: it should be between ' + lowestTemperature + ' and ' + highestTemperature + ' °' + unit + '.'
}
