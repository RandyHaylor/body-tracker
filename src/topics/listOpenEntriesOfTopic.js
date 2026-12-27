// The entries of a topic that still go on, the latest first, without those the
// user took off this list.

import { readTopicEntryTimes } from './readTopicEntryTimes.js'

export function listOpenEntriesOfTopic(userEntries, topicName, currentTime) {
  return userEntries
    .filter((oneEntry) => oneEntry.topicName === topicName && !oneEntry.isHiddenFromOpenList && readTopicEntryTimes(oneEntry, currentTime).isOpen)
    .sort((leftEntry, rightEntry) => new Date(rightEntry.timestamp) - new Date(leftEntry.timestamp))
}
