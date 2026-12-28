// What the user has to decide after a merge (user, 2026-12-27): something was deleted
// on one device, and changed on another without the first knowing. Worked out from the
// data, so "Decide later" needs no note. Cycles come first, each with everything in it
// that is meant, so that nothing is asked about twice.
// Returns [{ kind: 'cycle', id, records: [{ kind, id, record }], dataWasKept }
//          or { kind: 'topic' | 'entry' | a kind of listCycleRecords.js, id, record }].
//   dataWasKept: the cycle was removed, but its data was not

import { filterRootTopicsFromUserTopicList } from '../topics/filterRootTopicsFromUserTopicList.js'
import { listCycleRecords } from './listCycleRecords.js'
import { listCyclesWithState } from './listCyclesWithState.js'

const readArrayOrEmpty = (maybeArray) => (Array.isArray(maybeArray) ? maybeArray : [])

export function listOpenMergeQuestions(userData) {
  const deletionTimes = new Map(readArrayOrEmpty(userData.deletedRecords).map((oneDeletion) => [oneDeletion.id, oneDeletion.deletedAt]))
  const isUndecided = ({ id, keptAfter = '' }) => deletionTimes.has(id) && keptAfter < deletionTimes.get(id)
  const cycleRecords = listCycleRecords(userData)
  const describeRecord = ({ kind, id: recordId, record }) => ({ kind, id: recordId, record })

  const cycleQuestions = listCyclesWithState(userData).map(({ cycle, isRemoved }) => {
    const wasDeleted = isUndecided(cycle)
    const notSeenIds = isRemoved ? cycle.notSeenAtRemoval || [] : []
    const records = cycleRecords.filter((oneRecord) => (wasDeleted ? oneRecord.cycleId === cycle.id : notSeenIds.includes(oneRecord.id))).map(describeRecord)
    return { kind: 'cycle', id: cycle.id, records, dataWasKept: !wasDeleted }
  }).filter((oneQuestion) => oneQuestion.records.length > 0)

  const askedIds = new Set(cycleQuestions.flatMap((oneQuestion) => oneQuestion.records.map((oneRecord) => oneRecord.id)))
  const listUndecided = (records, kind) => records.filter(isUndecided).map((record) => ({ kind, id: record.id, record }))
  return [
    ...cycleQuestions,
    ...listUndecided(filterRootTopicsFromUserTopicList(readArrayOrEmpty(userData.userTopics)), 'topic'),
    ...listUndecided(readArrayOrEmpty(userData.userEntries), 'entry'),
    ...cycleRecords.filter(({ id: recordId, record }) => isUndecided(record) && !askedIds.has(recordId)).map(describeRecord)
  ]
}
