// Pure function: merge incoming UserData into existing UserData.
// Rules (see docs/persistence/user-data-merger-rules.md):
//   - Entries dedup by full JSON.stringify equality.
//   - Topics dedup by `name` field only. A detail comes with its topic or not at all.
//   - Existing always wins; no newest-wins; no field-level merge.
//   - Output assembly spreads from existing first, then incoming additions.
//   - Defensive Array.isArray on incoming.userEntries / incoming.userTopics only.
//   - v2 addition: cycles and their readings merge in
//     mergeIncomingCycleDataIntoExistingCycleData.js.

import { mergeIncomingCycleDataIntoExistingCycleData } from './mergeIncomingCycleDataIntoExistingCycleData.js'

const checkWhetherIsDetail = (topicDefinition) => topicDefinition.depth > 0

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

  const existingTopicNameList = existing.userTopics.filter(t => !checkWhetherIsDetail(t)).map(t => t.name)
  const existingTopicNames = new Set(existingTopicNameList)
  const addedDetailIds = new Set()

  const mergedTopics = [...existing.userTopics]
  let addedTopics = 0
  let skippedSameNamedTopics = 0
  const addedTopicsList = []
  const ignoredTopicsList = []

  for (const topic of incomingTopics.filter(t => !checkWhetherIsDetail(t))) {
    if (!existingTopicNames.has(topic.name)) {
      mergedTopics.push(topic)
      for (const detailId of topic.childPropertyIds || []) addedDetailIds.add(detailId)
      addedTopics++
      addedTopicsList.push(topic.name)
    } else {
      skippedSameNamedTopics++
      ignoredTopicsList.push(topic.name)
    }
  }

  mergedTopics.push(...incomingTopics.filter(t => checkWhetherIsDetail(t) && addedDetailIds.has(t.id)))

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
    existingTopics: existingTopicNameList,
    addedTopics: addedTopicsList,
    ignoredTopics: ignoredTopicsList
  }

  return { mergedData, report }
}
