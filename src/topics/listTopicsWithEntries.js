// The user's topics, and removed topics that still have entries, by name:
//   [{ topicId, topicName }]

import { filterRootTopicsFromUserTopicList } from './filterRootTopicsFromUserTopicList.js'
import { listMissingTopics } from './listMissingTopics.js'

export function listTopicsWithEntries(userTopics, userEntries) {
  return filterRootTopicsFromUserTopicList(userTopics).map((oneTopic) => ({ topicId: oneTopic.id, topicName: oneTopic.name }))
    .concat(listMissingTopics(userEntries, userTopics).map(({ topicId, topicName }) => ({ topicId, topicName })))
    .sort((leftTopic, rightTopic) => leftTopic.topicName.localeCompare(rightTopic.topicName))
}
