// Two versions of one entry: what was logged comes from the newer one. What follows
// the topic (which one it belongs to, the names, the end limit) comes from the one
// that knows the later version of the topic. So a rename never undoes a change, and
// a change never brings an old name back. Hiding it from the active ones counts
// separately: hidden on one device, it is hidden.

import { pickNewerRecord } from './pickNewerRecord.js'
import { readLatestKeptAfter } from './readLatestKeptAfter.js'

function readRank({ namesFrom = '', topicId, topicName, autoEndMinutes, details = [] }) {
  return namesFrom + ' ' + JSON.stringify([topicId, topicName, autoEndMinutes, details.map(({ detailId, detailName }) => [detailId, detailName])])
}

export function mergeEntryVersions(oneEntry, otherEntry) {
  const newerEntry = pickNewerRecord(oneEntry, otherEntry)
  const namedEntry = readRank(oneEntry) >= readRank(otherEntry) ? oneEntry : otherEntry
  const detailNames = new Map((namedEntry.details || []).map((oneDetail) => [oneDetail.detailId, oneDetail.detailName]))
  const bothHaveLimit = [oneEntry, otherEntry].every((oneVersion) => oneVersion.autoEndMinutes !== undefined)
  return {
    ...newerEntry,
    ...readLatestKeptAfter(oneEntry, otherEntry),
    topicId: namedEntry.topicId,
    topicName: namedEntry.topicName,
    ...(namedEntry.namesFrom ? { namesFrom: namedEntry.namesFrom } : {}),
    ...(bothHaveLimit ? { autoEndMinutes: namedEntry.autoEndMinutes } : {}),
    ...(oneEntry.isHiddenFromOpenList || otherEntry.isHiddenFromOpenList ? { isHiddenFromOpenList: true } : {}),
    details: (newerEntry.details || []).map((oneDetail) => ({ ...oneDetail, detailName: detailNames.get(oneDetail.detailId) || oneDetail.detailName }))
  }
}
