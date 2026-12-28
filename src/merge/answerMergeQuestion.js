// What an answer to a question of listOpenMergeQuestions changes. "Keep" notes the
// deletion it was kept against, so that it counts on every device. "Delete" makes a
// new deletion record that has seen the change (see noteChangesInUserData.js).
//   answer: 'keep' | 'delete'
// Returns the fields of the user data to replace.

import { answerRemovedCycleQuestion } from './answerRemovedCycleQuestion.js'

const FIELD_BY_KIND = { topic: 'userTopics', entry: 'userEntries', cycleSymptom: 'cycleEntries', notHavingPeriods: 'cycleEntries' }
const FIELD_IN_CYCLE_BY_KIND = { period: 'periods', break: 'breaks' }

export function answerMergeQuestion(userData, question, answer, currentTime) {
  if (question.kind === 'cycle') return answerRemovedCycleQuestion(userData, question, answer, currentTime)
  const { deletedAt } = userData.deletedRecords.find((oneDeletion) => oneDeletion.id === question.id)
  const deletedIds = [question.id].concat(question.record.childPropertyIds || [])
  const answerInList = (records = []) => (answer === 'keep'
    ? records.map((oneRecord) => (oneRecord.id === question.id ? { ...oneRecord, keptAfter: deletedAt } : oneRecord))
    : records.filter((oneRecord) => !deletedIds.includes(oneRecord.id)))

  const fieldInCycle = FIELD_IN_CYCLE_BY_KIND[question.kind]
  if (fieldInCycle) return { userCycles: (userData.userCycles || []).map((oneCycle) => ({ ...oneCycle, [fieldInCycle]: answerInList(oneCycle[fieldInCycle]) })) }
  const fieldName = FIELD_BY_KIND[question.kind]
  return { [fieldName]: answerInList(userData[fieldName]) }
}
