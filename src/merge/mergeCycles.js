// Merges the cycles of two versions of the user data, their settings, and what was
// reported in them: symptoms, periods and "I did not have a period". These match by ID
// only: nothing is joined, moved or left out because of its date. Periods the app
// found from logged flow come along from both sides, and estimates do not; both are to
// be worked out again.
//   A cycle removed with its data stays only while something is in it that the
// removing device had not seen, until the user decides. If another cycle is tracked by
// then, it waits among the removed ones, marked with waitsForAnswer.
//   mergedDeletedRecords: of both sides, see mergeDeletedRecords.js
// Returns { userCycles, removedCycles, cycleEntries, deletedRecords }.

import { joinCycles } from './joinCycles.js'
import { listCycleRecords } from './listCycleRecords.js'
import { listCyclesWithState } from './listCyclesWithState.js'
import { mergeCycleVersions } from './mergeCycleVersions.js'
import { mergeRecords } from './mergeRecords.js'
import { mergeSymptomVersions } from './mergeSymptomVersions.js'
import { pickNewerRecord } from './pickNewerRecord.js'
import { readLatestKeptAfter } from './readLatestKeptAfter.js'

const mergeVersions = (oneRecord, otherRecord) => ({ ...pickNewerRecord(oneRecord, otherRecord), ...readLatestKeptAfter(oneRecord, otherRecord) })

// The records of a list in all cycles of one side, each with its cycleId.
const listFromCycles = (oneSide, fieldName) => listCyclesWithState(oneSide)
  .flatMap(({ cycle }) => (cycle[fieldName] || []).filter((oneRecord) => !oneRecord.isPredicted).map((oneRecord) => ({ ...oneRecord, cycleId: cycle.id })))

const compareStarts = (leftRecord, rightRecord) => (leftRecord.startDate + ' ' + leftRecord.id < rightRecord.startDate + ' ' + rightRecord.id ? -1 : 1)

export function mergeCycles(oneUserData, otherUserData, mergedDeletedRecords) {
  const { sides, deletedRecords } = joinCycles([oneUserData, otherUserData], mergedDeletedRecords)
  const deletionsById = new Map(deletedRecords.map((oneDeletion) => [oneDeletion.id, oneDeletion]))
  const cycleEntries = mergeRecords(...sides.map((oneSide) => oneSide.cycleEntries || []), deletionsById, mergeSymptomVersions)
  const [periods, breaks] = ['periods', 'breaks']
    .map((fieldName) => mergeRecords(...sides.map((oneSide) => listFromCycles(oneSide, fieldName)), deletionsById, mergeVersions).sort(compareStarts))
  const presentCycleIds = new Map(cycleEntries.concat(periods, breaks).map((oneRecord) => [oneRecord.id, oneRecord.cycleId]))

  // A device can have two that became one only now.
  const versionsById = new Map()
  for (const oneSide of sides) {
    const presentRecords = listCycleRecords(oneSide).filter(({ id: recordId, cycleId }) => presentCycleIds.get(recordId) === cycleId)
    for (const { cycle, isRemoved } of listCyclesWithState(oneSide)) {
      const records = presentRecords.filter((oneRecord) => oneRecord.cycleId === cycle.id).map((oneRecord) => oneRecord.record)
      versionsById.set(cycle.id, (versionsById.get(cycle.id) || []).concat([{ cycle, isRemoved, records }]))
    }
  }
  const listedCycles = [...versionsById.values()].map((versions) => {
    const [firstVersion, ...otherVersions] = versions.length > 1 ? versions : [versions[0], versions[0]]
    const { cycle, ...otherParts } = otherVersions.reduce((mergedVersion, oneVersion) => ({
      ...mergeCycleVersions(mergedVersion, oneVersion), records: mergeRecords(mergedVersion.records, oneVersion.records, deletionsById)
    }), firstVersion)
    const pickOfCycle = (records) => records.filter((oneRecord) => oneRecord.cycleId === cycle.id).map(({ cycleId, ...oneRecord }) => oneRecord)
    return { ...otherParts, cycle: { ...cycle, periods: pickOfCycle(periods), breaks: pickOfCycle(breaks) } }
  })

  const isUndecided = ({ cycle }) => deletionsById.has(cycle.id) && (cycle.keptAfter || '') < deletionsById.get(cycle.id).deletedAt
  const presentCycles = listedCycles.filter((oneListed) => !isUndecided(oneListed) || oneListed.records.length > 0)
  // Only one is tracked: rather one that needs no answer.
  const [trackedCycle] = presentCycles.filter((oneListed) => !oneListed.isRemoved)
    .sort((leftListed, rightListed) => isUndecided(leftListed) - isUndecided(rightListed) || (leftListed.cycle.id < rightListed.cycle.id ? -1 : 1))
  return {
    userCycles: trackedCycle ? [trackedCycle.cycle] : [],
    removedCycles: presentCycles.filter((oneListed) => oneListed !== trackedCycle).map(({ cycle, isRemoved }) => (isRemoved ? cycle : { ...cycle, waitsForAnswer: true })),
    cycleEntries,
    deletedRecords
  }
}
