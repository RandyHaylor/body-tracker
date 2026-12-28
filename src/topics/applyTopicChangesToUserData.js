// Changes a topic together with everything that knows it by name: its entries, and
// the lists of topics left out in the cycle overview and the doctor report. Nothing that was logged is lost.
// Entries that are still going on get a new end limit; ended ones keep theirs.
//   editedTopic: from readEditableTopic, then changed. A detail without an id is
//                new; one with a formerName takes the values of that name along.
// Returns the fields of the user data to replace.

import { carryTopicChangesIntoEntry } from './carryTopicChangesIntoEntry.js'
import { readTopicEntryTimes } from './readTopicEntryTimes.js'
import { unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate } from './unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate.js'

export function applyTopicChangesToUserData(userData, topicId, editedTopic, { currentTime, generateIdentifier }) {
  const { userTopics, userEntries = [] } = userData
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

  const topicTemplate = unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate(topicId, changedTopics)
  const presentDetailNames = new Map(editedTopic.children
    .filter((oneDetail) => oneDetail.formerName !== undefined)
    .map((oneDetail) => [oneDetail.formerName, oneDetail.name]))
  const presentColorHex = changedTopic.color?.hex
  const changedColorHex = presentColorHex === formerTopic.color?.hex ? undefined : presentColorHex

  function changeEntry(userEntry) {
    if (userEntry.topicName === formerTopic.name) {
      const followsEndLimit = editedTopic.eventWithDuration && readTopicEntryTimes(userEntry, currentTime).isOpen
      return {
        ...carryTopicChangesIntoEntry(userEntry, { topicTemplate, topicColorHex: changedColorHex, presentDetailNames }),
        ...(followsEndLimit ? { autoEndMinutes: editedTopic.autoEndMinutes } : {})
      }
    }
    // Left from a removed topic that had this name.
    if (userEntry.topicName === editedTopic.name) {
      return carryTopicChangesIntoEntry(userEntry, { topicTemplate, topicColorHex: presentColorHex, presentDetailNames: new Map() })
    }
    return userEntry
  }

  function changeHiddenNames(cycles) {
    return cycles.map((oneCycle) => (oneCycle.hiddenOverviewTopicNames?.includes(formerTopic.name)
      ? { ...oneCycle, hiddenOverviewTopicNames: oneCycle.hiddenOverviewTopicNames.map((oneName) => (oneName === formerTopic.name ? editedTopic.name : oneName)) }
      : oneCycle))
  }

  const formerReportKey = 'topic ' + formerTopic.name
  return {
    userTopics: changedTopics,
    userEntries: userEntries.map(changeEntry),
    ...(userData.reportKeysLeftOut?.includes(formerReportKey)
      ? { reportKeysLeftOut: userData.reportKeysLeftOut.map((oneKey) => (oneKey === formerReportKey ? 'topic ' + editedTopic.name : oneKey)) }
      : {}),
    ...(userData.userCycles ? { userCycles: changeHiddenNames(userData.userCycles) } : {}),
    ...(userData.removedCycles ? { removedCycles: changeHiddenNames(userData.removedCycles) } : {})
  }
}
