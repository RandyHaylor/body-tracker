// Topics that have entries but no longer exist (user, 2026-12-27: "We never expire
// data that doesn't happen to have it's topic set up").
// Returns [{ topicName, entryCount }], by name.

import { filterRootTopicsFromUserTopicList } from './filterRootTopicsFromUserTopicList.js'

export function listMissingTopics(userEntries, userTopics) {
  const presentNames = new Set(filterRootTopicsFromUserTopicList(userTopics).map((oneTopic) => oneTopic.name))
  const entryCountsByName = new Map()
  for (const { topicName } of userEntries) {
    if (typeof topicName !== 'string' || !topicName || presentNames.has(topicName)) continue
    entryCountsByName.set(topicName, (entryCountsByName.get(topicName) || 0) + 1)
  }
  return [...entryCountsByName].map(([topicName, entryCount]) => ({ topicName, entryCount }))
    .sort((leftTopic, rightTopic) => leftTopic.topicName.localeCompare(rightTopic.topicName))
}
