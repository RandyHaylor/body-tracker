// Wrapper around mergeIncomingUserDataIntoExistingUserData that adds
// same-timestamp-different-content collision detection. Per the directive
// in docs/future-work/unlock-merge-with-passcode-and-conflict-handling.md
// (Directive 3): such collisions are NOT supported and are NOT merged.
// Only entries of the same topic collide; times have no seconds, so entries of
// different topics often start in the same minute (user, 2026-12-27: keep both).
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

  // Index existing entries by content, and by timestamp and topic for collision detection.
  const existingContents = new Set(existing.userEntries.map((oneEntry) => JSON.stringify(oneEntry)))
  const writeStartKey = ({ timestamp, topicName }) => JSON.stringify([timestamp, topicName])
  const existingByStart = new Map()
  for (const existingEntry of existing.userEntries) {
    if (existingEntry && existingEntry.timestamp != null) {
      existingByStart.set(writeStartKey(existingEntry), existingEntry)
    }
  }

  const eligibleIncomingEntries = []
  const skippedEntriesDueToTimestampCollisionWithDifferingContent = []

  for (const incomingEntry of incomingEntries) {
    const existingMatch = incomingEntry && existingByStart.get(writeStartKey(incomingEntry))
    // An identical one goes on to the merger, whose dedup path handles it silently.
    if (!existingMatch || existingContents.has(JSON.stringify(incomingEntry))) {
      eligibleIncomingEntries.push(incomingEntry)
    } else {
      // Same timestamp and topic, different content: not merged; collected for report.
      skippedEntriesDueToTimestampCollisionWithDifferingContent.push({
        timestamp: incomingEntry.timestamp,
        existingEntrySummary: summarizeEntryForCollisionReport(existingMatch),
        incomingEntrySummary: summarizeEntryForCollisionReport(incomingEntry),
      })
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
