// Builds the general entry for a topic reported on the cycle's New symptoms
// screen: the same record as the topic's own screen makes, at the chosen time.
// Details that were not picked get their default. Null if the topic is gone.
//   topicReading: { topicId, numericValues: { [detailId]: number }, when,
//                   until?: the end of a time range, durationState?: 'start',
//                   'update' or 'end', temperatureUnit?: the unit of the
//                   temperatures among them }

import { unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate } from './unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate.js'

const FALLBACK_TOPIC_COLOR_HEX = '#764ba2'

export function buildUserEntryFromQuickTopicReading({ topicId, numericValues, temperatureUnit, when, until, durationState }, userTopics, generateIdentifier) {
  const topic = userTopics.find((oneTopic) => oneTopic.id === topicId)
  if (!topic) return null
  const details = (topic.childPropertyIds || [])
    .map((detailIdentifier) => userTopics.find((oneTopic) => oneTopic.id === detailIdentifier))
    .filter(Boolean)
  return {
    id: generateIdentifier(),
    timestamp: when,
    ...(until ? { until } : {}),
    ...(durationState ? { durationState } : {}),
    topicName: topic.name,
    topicColor: topic.color?.hex || FALLBACK_TOPIC_COLOR_HEX,
    topicDefinitionJson: JSON.stringify(unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate(topicId, userTopics)),
    details: details.map((oneDetail) => ({
      detailName: oneDetail.name,
      numericValue: numericValues[oneDetail.id] ?? oneDetail.enabledFields?.numeric?.defaultValue ?? 0,
      ...(oneDetail.enabledFields?.numeric?.isTemperature ? { unit: temperatureUnit } : {}),
      textValue: oneDetail.enabledFields?.text?.defaultValue ?? ''
    }))
  }
}
