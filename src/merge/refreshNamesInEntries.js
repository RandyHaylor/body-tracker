// While a topic is set up, its entries carry its present names. That is no change of
// the entry, so a rename can never win against what was logged. namesFrom says how
// late the names are (see readNamesTime.js), also when they are written already.
// Returns the entries; those where nothing changes stay the same objects.

import { writeTopicNamesIntoEntry } from '../topics/writeTopicNamesIntoEntry.js'
import { listTopicsWithDetails } from './listTopicsWithDetails.js'
import { readNamesTime } from './readNamesTime.js'

export function refreshNamesInEntries(userEntries, userTopics) {
  const topicsById = new Map(listTopicsWithDetails(userTopics).map((oneTopic) => [oneTopic.id, oneTopic.definitions]))
  return userEntries.map((oneEntry) => {
    if (!topicsById.has(oneEntry.topicId)) return oneEntry
    const [topic, ...topicDetails] = topicsById.get(oneEntry.topicId)
    const namesTime = readNamesTime(topic)
    const namedEntry = writeTopicNamesIntoEntry(oneEntry, topic, topicDetails)
    if (oneEntry.namesFrom === namesTime && JSON.stringify(namedEntry) === JSON.stringify(oneEntry)) return oneEntry
    const { namesFrom: formerTime, ...namedFields } = namedEntry
    return { ...namedFields, ...(namesTime ? { namesFrom: namesTime } : {}) }
  })
}
