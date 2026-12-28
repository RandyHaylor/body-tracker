// Wrapper around mergeIncomingUserDataIntoExistingUserData that adds
// same-timestamp-different-content collision detection. Per the directive
// in docs/future-work/unlock-merge-with-passcode-and-conflict-handling.md
// (Directive 3): such collisions are NOT supported and are NOT merged.
// They are collected into a list for surfacing to the user. Other entries
// merge normally via the existing pure merger. Before all that, incoming topics
// get the names they have on this device (matchIncomingTopicsToExistingTopics.js).
//
// Returns:
//   {
//     mergedData,
//     report: {
//       ...the counts and topic names of mergeIncomingUserDataIntoExistingUserData,
//       successfullyMergedTopicCount,
//       successfullyMergedEntryCount,
//       skippedEntriesDueToTimestampCollisionWithDifferingContent: [
//         { timestamp, existingEntrySummary, incomingEntrySummary }
//       ]
//     }
//   }

import { matchIncomingTopicsToExistingTopics } from './matchIncomingTopicsToExistingTopics.js'
import { mergeIncomingUserDataIntoExistingUserData } from './mergeIncomingUserDataIntoExistingUserData.js'

function summarizeEntryForCollisionReport(entry) {
  return {
    topicName: entry.topicName,
    details: entry.details,
  }
}

export function buildMergeReportFromUserDataMergeOperation(existing, incomingUserData) {
  const incoming = matchIncomingTopicsToExistingTopics(existing, incomingUserData)
  const incomingEntries = incoming.userEntries

  // Index existing entries by timestamp for collision detection.
  const existingByTimestamp = new Map()
  for (const existingEntry of existing.userEntries) {
    if (existingEntry && existingEntry.timestamp != null) {
      existingByTimestamp.set(existingEntry.timestamp, existingEntry)
    }
  }

  const eligibleIncomingEntries = []
  const skippedEntriesDueToTimestampCollisionWithDifferingContent = []

  for (const incomingEntry of incomingEntries) {
    const existingMatch = existingByTimestamp.get(incomingEntry && incomingEntry.timestamp)
    if (existingMatch) {
      const existingKey = JSON.stringify(existingMatch)
      const incomingKey = JSON.stringify(incomingEntry)
      if (existingKey === incomingKey) {
        // Identical: pass through to merger so its dedup path handles it silently.
        eligibleIncomingEntries.push(incomingEntry)
      } else {
        // Same timestamp, different content: not merged; collected for report.
        skippedEntriesDueToTimestampCollisionWithDifferingContent.push({
          timestamp: incomingEntry.timestamp,
          existingEntrySummary: summarizeEntryForCollisionReport(existingMatch),
          incomingEntrySummary: summarizeEntryForCollisionReport(incomingEntry),
        })
      }
    } else {
      eligibleIncomingEntries.push(incomingEntry)
    }
  }

  const incomingForMerger = {
    ...incoming,
    userEntries: eligibleIncomingEntries,
  }

  const { mergedData, report: innerReport } = mergeIncomingUserDataIntoExistingUserData(
    existing,
    incomingForMerger
  )

  const report = {
    ...innerReport,
    successfullyMergedTopicCount: innerReport.topicsAdded,
    successfullyMergedEntryCount: innerReport.entriesAdded,
    skippedEntriesDueToTimestampCollisionWithDifferingContent,
  }

  return { mergedData, report }
}
