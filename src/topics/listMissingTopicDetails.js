// Details that entries of a topic have data for, but the topic no longer has
// (user, 2026-12-27: "restore missing").
//   editedTopic: from readEditableTopic, also with changes
// Returns [{ entryCount, detail }], by name. detail can be added to
// editedTopic.children. It is as its entries describe it (see
// readDetailFieldsFromEntries.js).

import { listLatestEntriesOfTopic } from './listLatestEntriesOfTopic.js'
import { listLoggedDetails } from './listLoggedDetails.js'
import { readDetailFieldsFromEntries } from './readDetailFieldsFromEntries.js'

export function listMissingTopicDetails(userEntries, topicId, editedTopic) {
  const presentIds = new Set(editedTopic.children.map((oneDetail) => oneDetail.id))
  const presentNames = new Set(editedTopic.children.flatMap((oneDetail) => [oneDetail.name, oneDetail.formerName]))
  const latestEntriesFirst = listLatestEntriesOfTopic(userEntries, topicId)
  return listLoggedDetails(latestEntriesFirst)
    .filter(({ detailId, detailName }) => !presentIds.has(detailId) && !presentNames.has(detailName))
    .map(({ detailId, detailName, entryCount }) => {
      const enabledFields = readDetailFieldsFromEntries(detailId, latestEntriesFirst)
      return { entryCount, detail: { id: detailId, name: detailName, formerName: detailName, enabledFields, formerFields: structuredClone(enabledFields) } }
    })
}
