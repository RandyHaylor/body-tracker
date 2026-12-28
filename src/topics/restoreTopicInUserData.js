// Brings back a topic that only its entries still know, with its former IDs, so
// they belong to it again. It gets the first color no other topic has.
// Returns the fields of the user data to replace; none if the topic is there.

import { defaultTopicColor, topicColorPalette } from '../colors/topicColorPalette.js'
import { buildTopicTemplateFromEntries } from './buildTopicTemplateFromEntries.js'
import { filterRootTopicsFromUserTopicList } from './filterRootTopicsFromUserTopicList.js'
import { flattenNestedTopicTemplateIntoTrackedPropertyDefinitionList } from './flattenNestedTopicTemplateIntoTrackedPropertyDefinitionList.js'
import { listLatestEntriesOfTopic } from './listLatestEntriesOfTopic.js'

export function restoreTopicInUserData({ userTopics = [], userEntries = [] }, topicId) {
  const presentTopics = filterRootTopicsFromUserTopicList(userTopics)
  const latestEntriesFirst = listLatestEntriesOfTopic(userEntries, topicId)
  if (presentTopics.some((oneTopic) => oneTopic.id === topicId) || latestEntriesFirst.length === 0) return {}
  const usedColors = new Set(presentTopics.map((oneTopic) => oneTopic.color?.hex))
  const color = topicColorPalette.find((oneColor) => !usedColors.has(oneColor.hex)) || defaultTopicColor
  const topicTemplate = buildTopicTemplateFromEntries(latestEntriesFirst)
  // Asked for in this order: the topic, then its details.
  const formerIds = [topicId, ...topicTemplate.children.map((oneDetail) => oneDetail.id)]
  return {
    userTopics: userTopics.concat(
      flattenNestedTopicTemplateIntoTrackedPropertyDefinitionList({ ...topicTemplate, color }, () => formerIds.shift())
    )
  }
}
