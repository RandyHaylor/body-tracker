// Topics that have entries but no longer exist (user, 2026-12-27: "We never expire
// data that doesn't happen to have it's topic set up").
// Returns [{ topicId, topicName, entryCount }], by name.

import { filterRootTopicsFromUserTopicList } from './filterRootTopicsFromUserTopicList.js'

export function listMissingTopics(userEntries, userTopics) {
  const presentIds = new Set(filterRootTopicsFromUserTopicList(userTopics).map((oneTopic) => oneTopic.id))
  const missingTopicsById = new Map()
  for (const { topicId, topicName } of userEntries) {
    if (!topicId || !topicName || presentIds.has(topicId)) continue
    const missingTopic = missingTopicsById.get(topicId) || { topicId, topicName, entryCount: 0 }
    missingTopicsById.set(topicId, { ...missingTopic, entryCount: missingTopic.entryCount + 1 })
  }
  return [...missingTopicsById.values()].sort((leftTopic, rightTopic) => leftTopic.topicName.localeCompare(rightTopic.topicName))
}
