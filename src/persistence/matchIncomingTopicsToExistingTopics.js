// Incoming user data with the names this device uses for its topics, so that a
// topic renamed on only one device stays one topic. What is on this device wins.
//   - A topic matches by id, else by name; its details do too.
//   - Incoming entries of a matched topic get its present names and color.
//   - An entry with the same content as one here becomes that one. Color, end
//     limit and the copy of the topic don't count: they come from the topic.
// Returns the incoming user data; nothing passed in is changed.

import { carryTopicChangesIntoEntry } from '../topics/carryTopicChangesIntoEntry.js'
import { filterRootTopicsFromUserTopicList } from '../topics/filterRootTopicsFromUserTopicList.js'
import { unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate } from '../topics/unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate.js'

const readArrayOrEmpty = (maybeArray) => (Array.isArray(maybeArray) ? maybeArray : [])

function writeLoggedContent({ topicColor, topicDefinitionJson, autoEndMinutes, ...loggedFields }) {
  return JSON.stringify(loggedFields)
}

function listDetails(rootTopic, userTopics) {
  return userTopics.filter((oneTopic) => readArrayOrEmpty(rootTopic.childPropertyIds).includes(oneTopic.id))
}

export function matchIncomingTopicsToExistingTopics(existing, incoming) {
  const existingRootTopics = filterRootTopicsFromUserTopicList(existing.userTopics)
  const incomingTopics = readArrayOrEmpty(incoming.userTopics)
  const matchesByIncomingName = new Map()
  for (const incomingTopic of filterRootTopicsFromUserTopicList(incomingTopics)) {
    const matchingTopic = existingRootTopics.find((oneTopic) => oneTopic.id === incomingTopic.id)
      || existingRootTopics.find((oneTopic) => oneTopic.name === incomingTopic.name)
    if (!matchingTopic) continue
    const existingDetails = listDetails(matchingTopic, existing.userTopics)
    const presentDetailNames = new Map()
    for (const { id, name } of listDetails(incomingTopic, incomingTopics)) {
      const matchingDetail = existingDetails.find((oneDetail) => oneDetail.id === id)
      if (matchingDetail) presentDetailNames.set(name, matchingDetail.name)
    }
    matchesByIncomingName.set(incomingTopic.name, {
      incomingId: incomingTopic.id,
      presentName: matchingTopic.name,
      topicTemplate: unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate(matchingTopic.id, existing.userTopics),
      topicColorHex: matchingTopic.color?.hex,
      presentDetailNames
    })
  }

  const readPresentName = (topicName) => matchesByIncomingName.get(topicName)?.presentName ?? topicName
  const existingEntriesByContent = new Map(existing.userEntries.map((oneEntry) => [writeLoggedContent(oneEntry), oneEntry]))
  function matchEntry(incomingEntry) {
    const topicMatch = matchesByIncomingName.get(incomingEntry?.topicName)
    if (!topicMatch) return incomingEntry
    const carriedEntry = carryTopicChangesIntoEntry(incomingEntry, topicMatch)
    return existingEntriesByContent.get(writeLoggedContent(carriedEntry)) || carriedEntry
  }
  const matchCycles = (cycles) => cycles.map((oneCycle) => (oneCycle.hiddenOverviewTopicNames
    ? { ...oneCycle, hiddenOverviewTopicNames: oneCycle.hiddenOverviewTopicNames.map(readPresentName) }
    : oneCycle))

  return {
    ...incoming,
    userTopics: incomingTopics.map((oneTopic) => (oneTopic.id === matchesByIncomingName.get(oneTopic.name)?.incomingId
      ? { ...oneTopic, name: readPresentName(oneTopic.name) }
      : oneTopic)),
    userEntries: readArrayOrEmpty(incoming.userEntries).map(matchEntry),
    ...(Array.isArray(incoming.userCycles) ? { userCycles: matchCycles(incoming.userCycles) } : {}),
    ...(Array.isArray(incoming.removedCycles) ? { removedCycles: matchCycles(incoming.removedCycles) } : {})
  }
}
