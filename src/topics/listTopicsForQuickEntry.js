// The user's topics that can be reported on the cycle's New symptoms screen:
//   [{ topicId, topicName, numericDetails: [{ detailId, detailName, isTemperature? }],
//      hasDuration?: it has a start and an end }]
// Text details can only be filled in on the topic's own screen.

import { filterRootTopicsFromUserTopicList } from './filterRootTopicsFromUserTopicList.js'

export function listTopicsForQuickEntry(userTopics) {
  return filterRootTopicsFromUserTopicList(userTopics)
    .map((oneTopic) => ({
      topicId: oneTopic.id,
      topicName: oneTopic.name,
      numericDetails: (oneTopic.childPropertyIds || [])
        .map((detailIdentifier) => userTopics.find((otherTopic) => otherTopic && otherTopic.id === detailIdentifier))
        .filter((oneDetail) => oneDetail && oneDetail.enabledFields?.numeric?.enabled)
        .map((oneDetail) => ({
          detailId: oneDetail.id, detailName: oneDetail.name, ...(oneDetail.enabledFields.numeric.isTemperature ? { isTemperature: true } : {})
        })),
      ...(oneTopic.eventWithDuration ? { hasDuration: true } : {})
    }))
}
