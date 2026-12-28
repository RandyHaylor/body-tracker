// The entries of a topic that the user gave no end, the latest first, without
// those they hid from the list. One that ended by itself stays on it, so that it
// can still get its real end (user, 2026-12-27).

export function listOpenEntriesOfTopic(userEntries, topicId) {
  return userEntries
    .filter((oneEntry) => oneEntry.topicId === topicId && !oneEntry.isHiddenFromOpenList && oneEntry.until === null)
    .sort((leftEntry, rightEntry) => new Date(rightEntry.timestamp) - new Date(leftEntry.timestamp))
}
