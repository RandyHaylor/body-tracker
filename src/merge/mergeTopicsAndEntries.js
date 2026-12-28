// Merges topics, their entries, and what is left out of the doctor report. Entries
// match by ID only; nothing is joined or left out because of its time. The result is
// the same in both directions, except for the order in the lists.
//   joinedTopics: from joinTopics.js
// Returns { userTopics, userEntries, reportKeysLeftOut?, reportKeysChanged? }.

import { mergeEntryVersions } from './mergeEntryVersions.js'
import { mergeRecords } from './mergeRecords.js'
import { mergeReportKeys } from './mergeReportKeys.js'
import { mergeTopics } from './mergeTopics.js'
import { refreshNamesInEntries } from './refreshNamesInEntries.js'
import { settleNamesOfMissingTopics } from './settleNamesOfMissingTopics.js'
import { writeFormerTopicIds } from './writeFormerTopicIds.js'

export function mergeTopicsAndEntries({ sides: [oneSide, otherSide], deletedRecords, topicIds, detailIds }) {
  const deletionsById = new Map(deletedRecords.map((oneDeletion) => [oneDeletion.id, oneDeletion]))
  const userTopics = writeFormerTopicIds(mergeTopics(oneSide.userTopics, otherSide.userTopics, deletionsById), topicIds, detailIds)
  const userEntries = mergeRecords(oneSide.userEntries || [], otherSide.userEntries || [], deletionsById, mergeEntryVersions)
  return {
    userTopics,
    userEntries: refreshNamesInEntries(settleNamesOfMissingTopics(userEntries, userTopics), userTopics),
    ...mergeReportKeys(oneSide, otherSide)
  }
}
