// A topic worked out from what its entries have. Without a color, because that is no
// part of the data (user, 2026-12-27). Default values, and details that were never
// logged, are not known.
//   latestEntriesFirst: all entries of the topic, the latest first
// Each detail also has its id.

import { listLoggedDetails } from './listLoggedDetails.js'
import { readDetailFieldsFromEntries } from './readDetailFieldsFromEntries.js'

export function buildTopicTemplateFromEntries(latestEntriesFirst) {
  return {
    name: latestEntriesFirst[0].topicName,
    eventWithDuration: latestEntriesFirst.some((oneEntry) => oneEntry.until !== undefined),
    autoEndMinutes: latestEntriesFirst.map((oneEntry) => oneEntry.autoEndMinutes).find(Number.isFinite),
    enabledFields: { numeric: { enabled: false, defaultValue: 0 }, text: { enabled: false, defaultValue: '' } },
    children: listLoggedDetails(latestEntriesFirst).map(({ detailId, detailName }) => ({
      id: detailId, name: detailName, enabledFields: readDetailFieldsFromEntries(detailId, latestEntriesFirst)
    }))
  }
}
