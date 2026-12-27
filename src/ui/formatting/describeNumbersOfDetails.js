// The numbers of a topic entry with their names, in the order given:
// 'Pain Level 5, 8, 4 · Nausea 3'. A name that only repeats the topic's is left
// out: '98.6 °F'. Empty text if there are no numbers.

import { formatTemperature } from '../../temperature/formatTemperature.js'

export function describeNumbersOfDetails(topicName, details, temperatureUnit) {
  const numbersByName = new Map()
  for (const { detailName, numericValue, unit } of details) {
    if (typeof numericValue !== 'number') continue
    const numberText = unit ? formatTemperature(numericValue, unit, temperatureUnit) : String(numericValue)
    numbersByName.set(detailName, (numbersByName.get(detailName) || []).concat([numberText]))
  }
  return [...numbersByName]
    .map(([detailName, numberTexts]) => (detailName === topicName ? '' : detailName + ' ') + numberTexts.join(', '))
    .join(' · ')
}
