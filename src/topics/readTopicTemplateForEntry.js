// What can be entered when an entry is changed: the details its topic has now, and
// those it has values for, so that nothing logged is out of reach. Without the
// topic: whatever the topic's entries have.
// Returns { eventWithDuration, autoEndMinutes, children: [{ id, name, enabledFields }] }.

import { buildTopicTemplateFromEntries } from './buildTopicTemplateFromEntries.js'
import { listLatestEntriesOfTopic } from './listLatestEntriesOfTopic.js'
import { readEditableTopic } from './readEditableTopic.js'

export function readTopicTemplateForEntry(userEntry, userTopics, userEntries) {
  if (!userTopics.some((oneTopic) => oneTopic.id === userEntry.topicId)) {
    return buildTopicTemplateFromEntries([userEntry].concat(listLatestEntriesOfTopic(userEntries, userEntry.topicId)))
  }
  const { eventWithDuration, autoEndMinutes, children } = readEditableTopic(userEntry.topicId, userTopics)
  const loggedDetails = buildTopicTemplateFromEntries([userEntry]).children
  const leftDetails = loggedDetails.filter((loggedDetail) => !children.some((oneDetail) => oneDetail.id === loggedDetail.id))
  return {
    eventWithDuration,
    autoEndMinutes,
    children: children.map(({ id, name, enabledFields }) => {
      const loggedFields = loggedDetails.find((oneDetail) => oneDetail.id === id)?.enabledFields
      return {
        id, name,
        enabledFields: {
          numeric: loggedFields?.numeric.enabled && !enabledFields.numeric.enabled ? loggedFields.numeric : enabledFields.numeric,
          text: loggedFields?.text.enabled && !enabledFields.text.enabled ? loggedFields.text : enabledFields.text
        }
      }
    }).concat(leftDetails)
  }
}
