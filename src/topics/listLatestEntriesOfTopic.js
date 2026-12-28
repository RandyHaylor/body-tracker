// All entries of a topic, the latest first.

export function listLatestEntriesOfTopic(userEntries, topicId) {
  return userEntries
    .filter((oneEntry) => oneEntry.topicId === topicId)
    .sort((leftEntry, rightEntry) => new Date(rightEntry.timestamp) - new Date(leftEntry.timestamp))
}
