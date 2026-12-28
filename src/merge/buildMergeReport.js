// What a merge changed on this device, for the user. Entries are those of topics and
// all that was reported in the cycle.
// Returns { entriesAdded, entriesChanged, entriesDeleted, addedTopics: names }.

import { filterRootTopicsFromUserTopicList } from '../topics/filterRootTopicsFromUserTopicList.js'
import { listCycleRecords } from './listCycleRecords.js'

const listChangeTimes = (userData) => new Map((userData.userEntries || []).concat(listCycleRecords(userData).map((oneRecord) => oneRecord.record))
  .map((oneRecord) => [oneRecord.id, oneRecord.changed]))

export function buildMergeReport(formerUserData, mergedUserData) {
  const [formerTimes, mergedTimes] = [formerUserData, mergedUserData].map(listChangeTimes)
  const formerTopicIds = new Set(filterRootTopicsFromUserTopicList(formerUserData.userTopics).flatMap(({ id: topicId, formerIds = [] }) => [topicId, ...formerIds]))
  const wasThere = ({ id: topicId, formerIds = [] }) => [topicId, ...formerIds].some((anyId) => formerTopicIds.has(anyId))
  const mergedIds = [...mergedTimes.keys()]
  return {
    entriesAdded: mergedIds.filter((recordId) => !formerTimes.has(recordId)).length,
    entriesChanged: mergedIds.filter((recordId) => formerTimes.has(recordId) && formerTimes.get(recordId) !== mergedTimes.get(recordId)).length,
    entriesDeleted: [...formerTimes.keys()].filter((recordId) => !mergedTimes.has(recordId)).length,
    addedTopics: filterRootTopicsFromUserTopicList(mergedUserData.userTopics).filter((oneTopic) => !wasThere(oneTopic)).map((oneTopic) => oneTopic.name)
  }
}
