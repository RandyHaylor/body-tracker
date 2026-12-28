// Brings back a topic that only its entries still know. It gets the first color no
// other topic has. The entries belong to it by name; what was logged stays as it is,
// only their color and copy of the topic follow, as when a topic is changed.
// Returns the fields of the user data to replace; none if the topic is there.

import { defaultTopicColor, topicColorPalette } from '../colors/topicColorPalette.js'
import { buildTopicTemplateFromEntries } from './buildTopicTemplateFromEntries.js'
import { carryTopicChangesIntoEntry } from './carryTopicChangesIntoEntry.js'
import { filterRootTopicsFromUserTopicList } from './filterRootTopicsFromUserTopicList.js'
import { flattenNestedTopicTemplateIntoTrackedPropertyDefinitionList } from './flattenNestedTopicTemplateIntoTrackedPropertyDefinitionList.js'
import { unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate } from './unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate.js'

export function restoreTopicInUserData({ userTopics = [], userEntries = [] }, topicName, generateIdentifier) {
  const presentTopics = filterRootTopicsFromUserTopicList(userTopics)
  const isOfTopic = (oneEntry) => oneEntry.topicName === topicName
  if (presentTopics.some((oneTopic) => oneTopic.name === topicName) || !userEntries.some(isOfTopic)) return {}
  const usedColors = new Set(presentTopics.map((oneTopic) => oneTopic.color?.hex))
  const color = topicColorPalette.find((oneColor) => !usedColors.has(oneColor.hex)) || defaultTopicColor
  const restoredDefinitions = flattenNestedTopicTemplateIntoTrackedPropertyDefinitionList(
    { ...buildTopicTemplateFromEntries(topicName, userEntries.filter(isOfTopic)), color }, generateIdentifier
  )
  const topicTemplate = unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate(restoredDefinitions[0].id, restoredDefinitions)
  return {
    userTopics: userTopics.concat(restoredDefinitions),
    userEntries: userEntries.map((oneEntry) => (isOfTopic(oneEntry)
      ? carryTopicChangesIntoEntry(oneEntry, { topicTemplate, topicColorHex: color.hex, presentDetailNames: new Map() })
      : oneEntry))
  }
}
