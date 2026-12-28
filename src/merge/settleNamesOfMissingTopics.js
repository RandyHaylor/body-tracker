// Entries of a topic that is not set up can hold different names, if a rename had not
// reached every device before the topic was removed. All get the latest one. If a topic
// with that name is set up, they belong to it, as when it is added on one device.

import { filterRootTopicsFromUserTopicList } from '../topics/filterRootTopicsFromUserTopicList.js'

export function settleNamesOfMissingTopics(userEntries, userTopics) {
  const presentTopics = filterRootTopicsFromUserTopicList(userTopics)
  const presentIds = new Set(presentTopics.map((oneTopic) => oneTopic.id))
  const presentIdsByName = new Map(presentTopics.map((oneTopic) => [oneTopic.name, oneTopic.id]))
  const readRank = ({ namesFrom = '', topicName }) => namesFrom + ' ' + topicName
  const latestNamesById = new Map()
  for (const oneEntry of userEntries) {
    const latestEntry = latestNamesById.get(oneEntry.topicId)
    if (!latestEntry || readRank(oneEntry) > readRank(latestEntry)) latestNamesById.set(oneEntry.topicId, oneEntry)
  }
  return userEntries.map((oneEntry) => {
    if (presentIds.has(oneEntry.topicId)) return oneEntry
    const { topicName, namesFrom } = latestNamesById.get(oneEntry.topicId)
    if (presentIdsByName.has(topicName)) return { ...oneEntry, topicId: presentIdsByName.get(topicName), topicName }
    if (oneEntry.topicName === topicName && oneEntry.namesFrom === namesFrom) return oneEntry
    return { ...oneEntry, topicName, ...(namesFrom ? { namesFrom } : {}) }
  })
}
