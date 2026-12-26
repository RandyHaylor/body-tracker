// Pure function: merge incoming UserData into existing UserData.
// Rules (see docs/persistence/user-data-merger-rules.md):
//   - Entries dedup by full JSON.stringify equality.
//   - Topics dedup by `name` field only.
//   - Existing always wins; no newest-wins; no field-level merge.
//   - Output assembly spreads from existing first, then incoming additions.
//   - Defensive Array.isArray on incoming.userEntries / incoming.userTopics only.
//   - v2 addition: cycles and their readings merge in
//     mergeIncomingCycleDataIntoExistingCycleData.js.

import { mergeIncomingCycleDataIntoExistingCycleData } from './mergeIncomingCycleDataIntoExistingCycleData.js'

export function mergeIncomingUserDataIntoExistingUserData(existing, incoming) {
  const incomingEntries = Array.isArray(incoming.userEntries) ? incoming.userEntries : []
  const incomingTopics = Array.isArray(incoming.userTopics) ? incoming.userTopics : []

  const existingEntriesSet = new Set(
    existing.userEntries.map(e => JSON.stringify(e))
  )

  const mergedEntries = [...existing.userEntries]
  let addedEntries = 0
  let skippedIdenticalEntries = 0

  for (const entry of incomingEntries) {
    const entryKey = JSON.stringify(entry)
    if (!existingEntriesSet.has(entryKey)) {
      mergedEntries.push(entry)
      addedEntries++
    } else {
      skippedIdenticalEntries++
    }
  }

  const existingTopicNames = new Set(
    existing.userTopics.map(t => t.name)
  )

  const mergedTopics = [...existing.userTopics]
  let addedTopics = 0
  let skippedSameNamedTopics = 0
  const addedTopicsList = []
  const ignoredTopicsList = []

  for (const topic of incomingTopics) {
    if (!existingTopicNames.has(topic.name)) {
      mergedTopics.push(topic)
      addedTopics++
      addedTopicsList.push(topic.name)
    } else {
      skippedSameNamedTopics++
      ignoredTopicsList.push(topic.name)
    }
  }

  console.log('[Merge] Data merge completed:')
  console.log(`  - Topics: ${addedTopics} added, ${skippedSameNamedTopics} skipped (same name)`)
  console.log(`  - Entries: ${addedEntries} added, ${skippedIdenticalEntries} skipped (identical)`)
  console.log(`  - Total topics after merge: ${mergedTopics.length}`)
  console.log(`  - Total entries after merge: ${mergedEntries.length}`)

  const mergedData = {
    ...existing,
    ...mergeIncomingCycleDataIntoExistingCycleData(existing, incoming),
    userTopics: mergedTopics,
    userEntries: mergedEntries
  }

  const report = {
    topicsAdded: addedTopics,
    topicsSkipped: skippedSameNamedTopics,
    entriesAdded: addedEntries,
    entriesDuplicatesSkipped: skippedIdenticalEntries,
    existingTopics: existing.userTopics.map(t => t.name),
    addedTopics: addedTopicsList,
    ignoredTopics: ignoredTopicsList
  }

  return { mergedData, report }
}
