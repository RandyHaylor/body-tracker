// Details that entries of a topic have data for, but the topic no longer has
// (user, 2026-12-27: "restore missing").
//   topicName:   the name its entries know it by
//   editedTopic: from readEditableTopic, also with changes
// Returns [{ entryCount, detail }], by name. detail can be added to
// editedTopic.children. Its settings are those of the latest entry with it, and
// whatever any entry has data for is on. Whether its number is a temperature,
// the latest entry with a number decides.

import { readTopicTemplateOfEntry } from './readTopicTemplateOfEntry.js'

const NO_FIELDS = { numeric: { enabled: false, defaultValue: 0 }, text: { enabled: false, defaultValue: '' } }

function readFieldsFromEntries(detailName, latestEntriesFirst) {
  const loggedDetails = latestEntriesFirst.flatMap((oneEntry) => oneEntry.details).filter((oneDetail) => oneDetail.detailName === detailName)
  const latestTemplate = readTopicTemplateOfEntry(latestEntriesFirst[0]).children.find((oneDetail) => oneDetail.name === detailName)
  const { numeric, text } = structuredClone(latestTemplate?.enabledFields || NO_FIELDS)
  const latestNumber = loggedDetails.find((oneDetail) => typeof oneDetail.numericValue === 'number')
  if (latestNumber) {
    numeric.enabled = true
    if (latestNumber.unit) numeric.isTemperature = true
    else delete numeric.isTemperature
  }
  if (loggedDetails.some((oneDetail) => oneDetail.textValue)) text.enabled = true
  return { numeric, text }
}

export function listMissingTopicDetails(userEntries, topicName, editedTopic) {
  const presentNames = new Set(editedTopic.children.flatMap((oneDetail) => [oneDetail.name, oneDetail.formerName]))
  const latestEntriesFirst = userEntries
    .filter((oneEntry) => oneEntry.topicName === topicName && Array.isArray(oneEntry.details))
    .sort((leftEntry, rightEntry) => new Date(rightEntry.timestamp) - new Date(leftEntry.timestamp))
  const missingNames = new Set(latestEntriesFirst.flatMap((oneEntry) => oneEntry.details.map((oneDetail) => oneDetail.detailName))
    .filter((detailName) => !presentNames.has(detailName)))
  return [...missingNames].sort((leftName, rightName) => leftName.localeCompare(rightName)).map((detailName) => {
    const entriesWithDetail = latestEntriesFirst.filter((oneEntry) => oneEntry.details.some((oneDetail) => oneDetail.detailName === detailName))
    const enabledFields = readFieldsFromEntries(detailName, entriesWithDetail)
    return {
      entryCount: entriesWithDetail.length,
      detail: { name: detailName, formerName: detailName, enabledFields, formerFields: structuredClone(enabledFields) }
    }
  })
}
