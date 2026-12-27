// What a merge did, as text for the user. Mirrors v1 App.vue formatMergeReport,
// plus the entries that could not be merged (see
// docs/future-work/unlock-merge-with-passcode-and-conflict-handling.md).
//   mergeReport: what buildMergeReportFromUserDataMergeOperation returned

import { formatDateAndTime } from './formatDateAndTime.js'

const NOT_MERGED_TEXT = 'These entries from the imported backup were not merged in because an entry with the same timestamp already exists locally with different content. Merging two distinct entries that share a timestamp is not supported. You can edit the affected entries manually if desired.'

export function formatMergeReport(mergeReport) {
  const buildList = (headingText, itemTexts) => (
    itemTexts.length > 0 ? [[headingText, ...itemTexts.map((oneText) => '  • ' + oneText)].join('\n')] : []
  )
  return [
    'Topics: ' + mergeReport.topicsAdded + ' added, ' + mergeReport.topicsSkipped + ' skipped\n'
      + 'Entries: ' + mergeReport.entriesAdded + ' added, ' + mergeReport.entriesDuplicatesSkipped + ' duplicates skipped',
    ...buildList('Existing Topics:', mergeReport.existingTopics),
    ...buildList('Added Topics:', mergeReport.addedTopics),
    ...buildList('Ignored Topics (already exist):', mergeReport.ignoredTopics),
    ...buildList(NOT_MERGED_TEXT, mergeReport.skippedEntriesDueToTimestampCollisionWithDifferingContent.map(
      (oneEntry) => oneEntry.incomingEntrySummary.topicName + ', ' + formatDateAndTime(oneEntry.timestamp)
    ))
  ].join('\n\n')
}
