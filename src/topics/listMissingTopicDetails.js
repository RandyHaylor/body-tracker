// Details that entries of a topic have data for, but the topic no longer has
// (user, 2026-12-27: "restore missing").
//   topicName:   the name its entries know it by
//   editedTopic: from readEditableTopic, also with changes
// Returns [{ entryCount, detail }], by name. detail can be added to
// editedTopic.children. Its settings are those of the latest entry with it (see
// readDetailFieldsFromEntries.js).

import { readDetailFieldsFromEntries } from './readDetailFieldsFromEntries.js'
import { readTopicTemplateOfEntry } from './readTopicTemplateOfEntry.js'

export function listMissingTopicDetails(userEntries, topicName, editedTopic) {
  const presentNames = new Set(editedTopic.children.flatMap((oneDetail) => [oneDetail.name, oneDetail.formerName]))
  const latestEntriesFirst = userEntries
    .filter((oneEntry) => oneEntry.topicName === topicName && Array.isArray(oneEntry.details))
    .sort((leftEntry, rightEntry) => new Date(rightEntry.timestamp) - new Date(leftEntry.timestamp))
  const missingNames = new Set(latestEntriesFirst.flatMap((oneEntry) => oneEntry.details.map((oneDetail) => oneDetail.detailName))
    .filter((detailName) => !presentNames.has(detailName)))
  return [...missingNames].sort((leftName, rightName) => leftName.localeCompare(rightName)).map((detailName) => {
    const entriesWithDetail = latestEntriesFirst.filter((oneEntry) => oneEntry.details.some((oneDetail) => oneDetail.detailName === detailName))
    const latestTemplate = readTopicTemplateOfEntry(entriesWithDetail[0]).children.find((oneDetail) => oneDetail.name === detailName)
    const enabledFields = readDetailFieldsFromEntries(detailName, entriesWithDetail, latestTemplate?.enabledFields)
    return {
      entryCount: entriesWithDetail.length,
      detail: { name: detailName, formerName: detailName, enabledFields, formerFields: structuredClone(enabledFields) }
    }
  })
}
