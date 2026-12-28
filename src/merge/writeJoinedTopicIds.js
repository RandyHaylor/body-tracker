// One side of a merge, with the present IDs of topics and details that became one:
// in its topics, its entries, and the lists of topics left out.
//   topicIds, detailIds: see createIdJoiner.js

import { listTopicsWithDetails } from './listTopicsWithDetails.js'
import { mergeTopicVersions } from './mergeTopicVersions.js'
import { writeJoinedDetailIds } from './writeJoinedDetailIds.js'

const REPORT_KEY_START = 'topic '
const HIDDEN_LIST_NAME = 'hiddenOverviewTopicIds'

const readArrayOrEmpty = (maybeArray) => (Array.isArray(maybeArray) ? maybeArray : [])
const listUnique = (texts) => [...new Set(texts)].sort()

// Two former names of one thing: the later time counts.
function renameTimes(times, renameKey) {
  const renamedTimes = {}
  for (const [formerKey, changedTime] of Object.entries(times)) {
    const presentKey = renameKey(formerKey)
    if (!(renamedTimes[presentKey] > changedTime)) renamedTimes[presentKey] = changedTime
  }
  return renamedTimes
}

export function writeJoinedTopicIds(oneSide, topicIds, detailIds) {
  if (topicIds.listFormerIds().length + detailIds.listFormerIds().length === 0) return oneSide

  const topicsById = new Map()
  for (const formerTopic of listTopicsWithDetails(oneSide.userTopics)) {
    const { changed, definitions: [topic, ...details] } = writeJoinedDetailIds(formerTopic, detailIds)
    const topicId = topicIds.readPresentId(topic.id)
    const oneTopic = { id: topicId, changed, definitions: [{ ...topic, id: topicId }, ...details] }
    topicsById.set(topicId, topicsById.has(topicId) ? mergeTopicVersions(topicsById.get(topicId), oneTopic) : oneTopic)
  }

  const writeReportKey = (oneKey) => (oneKey.startsWith(REPORT_KEY_START) ? REPORT_KEY_START + topicIds.readPresentId(oneKey.slice(REPORT_KEY_START.length)) : oneKey)
  function writeSettingName(settingName) {
    const [fieldName, topicId] = settingName.split(' ')
    return fieldName === HIDDEN_LIST_NAME && topicId ? fieldName + ' ' + topicIds.readPresentId(topicId) : settingName
  }
  const writeCycles = (cycles) => cycles.map((oneCycle) => ({
    ...oneCycle,
    ...(oneCycle[HIDDEN_LIST_NAME] ? { [HIDDEN_LIST_NAME]: listUnique(oneCycle[HIDDEN_LIST_NAME].map(topicIds.readPresentId)) } : {}),
    ...(oneCycle.fieldsChanged ? { fieldsChanged: renameTimes(oneCycle.fieldsChanged, writeSettingName) } : {})
  }))
  return {
    ...oneSide,
    userTopics: [...topicsById.values()].flatMap((oneTopic) => oneTopic.definitions),
    userEntries: readArrayOrEmpty(oneSide.userEntries).map((oneEntry) => ({
      ...oneEntry,
      topicId: topicIds.readPresentId(oneEntry.topicId),
      details: readArrayOrEmpty(oneEntry.details).map((oneDetail) => ({ ...oneDetail, detailId: detailIds.readPresentId(oneDetail.detailId) }))
    })),
    ...(oneSide.reportKeysLeftOut ? { reportKeysLeftOut: listUnique(oneSide.reportKeysLeftOut.map(writeReportKey)) } : {}),
    ...(oneSide.reportKeysChanged ? { reportKeysChanged: renameTimes(oneSide.reportKeysChanged, writeReportKey) } : {}),
    ...(oneSide.userCycles ? { userCycles: writeCycles(oneSide.userCycles) } : {}),
    ...(oneSide.removedCycles ? { removedCycles: writeCycles(oneSide.removedCycles) } : {})
  }
}
