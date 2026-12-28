// The entries as they were, but as the present topics have them: a value can have
// joined a detail with the same name, or an entry a topic. The user changed the topic
// then, not the entry. Compared with these, only what they changed in an entry is left.
// Returns the former entries; those that are the same objects now stay as they are.

import { filterRootTopicsFromUserTopicList } from '../topics/filterRootTopicsFromUserTopicList.js'
import { writeTopicNamesIntoEntry } from '../topics/writeTopicNamesIntoEntry.js'

export function writeTopicChangesIntoFormerEntries(formerEntries, changedEntries, userTopics) {
  const changedEntriesById = new Map(changedEntries.map((oneEntry) => [oneEntry.id, oneEntry]))
  const topicsById = new Map(filterRootTopicsFromUserTopicList(userTopics).map((oneTopic) => [oneTopic.id, oneTopic]))
  return formerEntries.map((formerEntry) => {
    const changedEntry = changedEntriesById.get(formerEntry.id)
    const topic = topicsById.get(changedEntry?.topicId)
    if (!topic || changedEntry === formerEntry) return formerEntry
    return writeTopicNamesIntoEntry(formerEntry, topic, userTopics.filter((oneDefinition) => (topic.childPropertyIds || []).includes(oneDefinition.id)))
  })
}
