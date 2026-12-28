// A topic worked out from its entries: as the copy in the latest one describes it.
// Without a readable copy, from what was logged. Without a color, because that is
// no part of the data (user, 2026-12-27).
//   topicEntries: all entries of the topic, in any order

import { readDetailFieldsFromEntries } from './readDetailFieldsFromEntries.js'
import { readTopicTemplateOfEntry } from './readTopicTemplateOfEntry.js'

export function buildTopicTemplateFromEntries(topicName, topicEntries) {
  const latestEntriesFirst = topicEntries
    .map((oneEntry) => ({ ...oneEntry, details: Array.isArray(oneEntry.details) ? oneEntry.details : [] }))
    .sort((leftEntry, rightEntry) => new Date(rightEntry.timestamp) - new Date(leftEntry.timestamp))
  const latestCopy = readTopicTemplateOfEntry(latestEntriesFirst[0])
  const copiedDetails = latestCopy.children
  const detailNames = copiedDetails.length > 0
    ? copiedDetails.map((oneDetail) => oneDetail.name)
    : latestEntriesFirst.flatMap((oneEntry) => oneEntry.details.map((oneDetail) => oneDetail.detailName)).sort((leftName, rightName) => leftName.localeCompare(rightName))
  return {
    name: topicName,
    eventWithDuration: typeof latestCopy.eventWithDuration === 'boolean'
      ? latestCopy.eventWithDuration
      : latestEntriesFirst.some((oneEntry) => oneEntry.until !== undefined),
    autoEndMinutes: [latestCopy, ...latestEntriesFirst].map((oneSource) => oneSource.autoEndMinutes).find(Number.isFinite),
    enabledFields: { numeric: { enabled: false, defaultValue: 0 }, text: { enabled: false, defaultValue: '' } },
    children: [...new Set(detailNames)].map((detailName) => ({
      name: detailName,
      enabledFields: readDetailFieldsFromEntries(detailName, latestEntriesFirst, copiedDetails.find((oneDetail) => oneDetail.name === detailName)?.enabledFields)
    }))
  }
}
