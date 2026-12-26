// The Temperature topic, in the format of every topic template.

import temperatureDefinition from './temperature.json' with { type: 'json' }

export function createTemperatureTopicTemplate() {
  return structuredClone(temperatureDefinition.topicTemplate)
}
