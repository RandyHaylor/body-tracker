// The names of the user's topics, and of removed topics that still have
// entries, by name.

import { filterRootTopicsFromUserTopicList } from './filterRootTopicsFromUserTopicList.js'

export function listTopicNamesWithEntries(userTopics, userEntries) {
  return [...new Set(filterRootTopicsFromUserTopicList(userTopics).map((oneTopic) => oneTopic.name)
    .concat(userEntries.map((oneEntry) => oneEntry.topicName)))]
    .sort((leftName, rightName) => leftName.localeCompare(rightName))
}
