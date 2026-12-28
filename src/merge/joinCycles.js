// Only one Menstrual Cycle exists, so one set up on each device becomes one: the
// smaller ID stays, on every device, and the cycle remembers the other one
// (formerIds), also after it was removed. Its symptoms stay as they were reported,
// both sets. A cycle that was removed with its data is not joined with one set up
// since: the user decides about it first.
//   deletedRecords: of both sides, already merged
// Returns { sides: both sides with the same IDs for the same cycles, deletedRecords }.

import { createIdJoiner } from './createIdJoiner.js'

const readArrayOrEmpty = (maybeArray) => (Array.isArray(maybeArray) ? maybeArray : [])
const listCycles = ({ userCycles, removedCycles }) => readArrayOrEmpty(userCycles).concat(readArrayOrEmpty(removedCycles))

export function joinCycles(bothSides, deletedRecords) {
  const { join, readPresentId, listFormerIds } = createIdJoiner()

  const allCycles = bothSides.flatMap(listCycles)
  for (const { id, formerIds = [] } of allCycles.concat(deletedRecords)) for (const formerId of formerIds) join(id, formerId)
  const deletionTimes = new Map(deletedRecords.map((oneDeletion) => [readPresentId(oneDeletion.id), oneDeletion.deletedAt]))
  const isDeleted = (anyCycle) => allCycles.filter((oneCycle) => readPresentId(oneCycle.id) === readPresentId(anyCycle.id))
    .every(({ keptAfter = '' }) => keptAfter < (deletionTimes.get(readPresentId(anyCycle.id)) || ''))
  const joinableCycles = allCycles.filter((oneCycle) => oneCycle.createdFromPreset && !isDeleted(oneCycle))
  for (const oneCycle of joinableCycles) {
    for (const otherCycle of joinableCycles) if (oneCycle.createdFromPreset === otherCycle.createdFromPreset) join(oneCycle.id, otherCycle.id)
  }
  if (listFormerIds().length === 0) return { sides: bothSides, deletedRecords }

  function writePresentId(oneRecord) {
    const presentId = readPresentId(oneRecord.id)
    const formerIds = listFormerIds(presentId)
    return formerIds.length > 0 ? { ...oneRecord, id: presentId, formerIds } : oneRecord
  }
  const writeCycleId = (oneRecord) => (oneRecord.cycleId ? { ...oneRecord, cycleId: readPresentId(oneRecord.cycleId) } : oneRecord)
  return {
    sides: bothSides.map((oneSide) => ({
      ...oneSide,
      userCycles: readArrayOrEmpty(oneSide.userCycles).map(writePresentId),
      removedCycles: readArrayOrEmpty(oneSide.removedCycles).map(writePresentId),
      cycleEntries: readArrayOrEmpty(oneSide.cycleEntries).map(writeCycleId)
    })),
    deletedRecords: deletedRecords.map((oneDeletion) => writeCycleId(writePresentId(oneDeletion)))
  }
}
