// Changes a topic, and its names in its entries. Nothing that was logged is lost.
// Entries that are still going on get a new end limit; ended ones keep theirs.
//   editedTopic: from readEditableTopic, then changed. A detail without an id is new.
// Returns the fields of the user data to replace.

import { filterRootTopicsFromUserTopicList } from './filterRootTopicsFromUserTopicList.js'
import { readTopicEntryTimes } from './readTopicEntryTimes.js'
import { writeTopicNamesIntoEntry } from './writeTopicNamesIntoEntry.js'

export function applyTopicChangesToUserData({ userTopics, userEntries = [] }, topicId, editedTopic, { currentTime, generateIdentifier }) {
  const formerTopic = userTopics.find((oneTopic) => oneTopic.id === topicId)
  const editedDetails = editedTopic.children.map(({ id = generateIdentifier(), name, enabledFields }) => ({
    id, depth: 1, name, childPropertyIds: [], eventWithDuration: false, enabledFields
  }))
  const changedTopic = {
    ...formerTopic,
    name: editedTopic.name,
    childPropertyIds: editedDetails.map((oneDetail) => oneDetail.id),
    eventWithDuration: editedTopic.eventWithDuration,
    autoEndMinutes: editedTopic.autoEndMinutes,
    ...(editedTopic.color ? { color: editedTopic.color } : {})
  }
  const changedTopics = userTopics
    .filter((oneTopic) => !formerTopic.childPropertyIds.includes(oneTopic.id))
    .flatMap((oneTopic) => (oneTopic.id === topicId ? [changedTopic, ...editedDetails] : [oneTopic]))
  const presentTopicIds = new Set(filterRootTopicsFromUserTopicList(userTopics).map((oneTopic) => oneTopic.id))

  function changeEntry(userEntry) {
    if (userEntry.topicId === topicId) {
      const followsEndLimit = editedTopic.eventWithDuration && readTopicEntryTimes(userEntry, currentTime).isOpen
      return {
        ...writeTopicNamesIntoEntry(userEntry, changedTopic, editedDetails),
        ...(followsEndLimit ? { autoEndMinutes: editedTopic.autoEndMinutes } : {})
      }
    }
    // Left from a removed topic that had this name.
    const isLeftFromSameName = userEntry.topicName === editedTopic.name && !presentTopicIds.has(userEntry.topicId)
    return isLeftFromSameName ? writeTopicNamesIntoEntry(userEntry, changedTopic, editedDetails) : userEntry
  }

  return { userTopics: changedTopics, userEntries: userEntries.map(changeEntry) }
}
