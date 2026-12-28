// Merges two lists of records of one kind: by ID, the newer version wins, and a
// deletion removes what it had seen.
//   deletionsById:  Map, already merged
//   mergeVersions?: for what does not go with the newer version
// Returns the records, first those of the first list, in their order.

import { checkWhetherDeletionHolds } from './checkWhetherDeletionHolds.js'
import { pickNewerRecord } from './pickNewerRecord.js'

export function mergeRecords(oneList, otherList, deletionsById, mergeVersions = pickNewerRecord) {
  const recordsById = new Map(oneList.map((oneRecord) => [oneRecord.id, oneRecord]))
  for (const otherRecord of otherList) {
    const oneRecord = recordsById.get(otherRecord.id)
    recordsById.set(otherRecord.id, oneRecord ? mergeVersions(oneRecord, otherRecord) : otherRecord)
  }
  return [...recordsById.values()].filter((oneRecord) => !checkWhetherDeletionHolds(deletionsById.get(oneRecord.id), oneRecord))
}
