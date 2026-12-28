// Adds a new topic. If entries of a removed topic with the same name are left, it
// takes over that topic's ID and the IDs of its details, so they belong to it.
//   topicDefinitions: the topic and its details, from
//                     flattenNestedTopicTemplateIntoTrackedPropertyDefinitionList
// Returns the fields of the user data to replace.

import { listMissingTopics } from './listMissingTopics.js'

export function addTopicToUserData({ userTopics = [], userEntries = [] }, topicDefinitions) {
  const [newTopic] = topicDefinitions
  const formerTopic = newTopic && listMissingTopics(userEntries, userTopics).find((oneTopic) => oneTopic.topicName === newTopic.name)
  if (!formerTopic) return { userTopics: userTopics.concat(topicDefinitions) }

  const loggedDetails = userEntries.filter((oneEntry) => oneEntry.topicId === formerTopic.topicId).flatMap((oneEntry) => oneEntry.details || [])
  const readFormerId = (oneDefinition) => (oneDefinition === newTopic
    ? formerTopic.topicId
    : loggedDetails.find((oneDetail) => oneDetail.detailName === oneDefinition.name)?.detailId || oneDefinition.id)
  const presentIds = new Map(topicDefinitions.map((oneDefinition) => [oneDefinition.id, readFormerId(oneDefinition)]))
  return {
    userTopics: userTopics.concat(topicDefinitions.map((oneDefinition) => ({
      ...oneDefinition,
      id: presentIds.get(oneDefinition.id),
      childPropertyIds: oneDefinition.childPropertyIds.map((oneId) => presentIds.get(oneId))
    })))
  }
}
