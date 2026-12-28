// Compares the records of one kind before and after a change by the user. A new or
// changed one gets its change time, and one that is gone leaves a deletion record.
// A record that comes from another device brings its own change time and keeps it.
//   readContent(record): what counts as the record's content. Its change time and the
//                        answer to keep it (keptAfter) never do.
//   formerDeletedRecords: a record that was deleted and is back is marked as kept
//                         against its deletion (keptAfter)
// Returns { records, deletedRecords: the new ones }.

import { readNextChangeTime } from './readNextChangeTime.js'
import { writeInFixedOrder } from './writeInFixedOrder.js'

export function noteChangesInRecords({ kind, formerRecords, changedRecords, formerDeletedRecords, readContent, currentTime }) {
  const formerById = new Map(formerRecords.map((oneRecord) => [oneRecord.id, oneRecord]))
  const writeContent = (oneRecord) => {
    const { changed, keptAfter, ...content } = readContent(oneRecord)
    return writeInFixedOrder(content)
  }

  const records = changedRecords.map((savedRecord) => {
    const formerRecord = formerById.get(savedRecord.id)
    if (savedRecord === formerRecord) return savedRecord
    const oneRecord = formerRecord?.keptAfter && !savedRecord.keptAfter ? { ...savedRecord, keptAfter: formerRecord.keptAfter } : savedRecord
    const comesFromElsewhere = oneRecord.changed !== undefined && oneRecord.changed !== formerRecord?.changed
    if (comesFromElsewhere) return oneRecord
    if (formerRecord && writeContent(oneRecord) === writeContent(formerRecord)) {
      return oneRecord.changed === formerRecord.changed ? oneRecord : { ...oneRecord, changed: formerRecord.changed }
    }
    const deletion = formerRecord ? undefined : formerDeletedRecords.find((oneDeletion) => oneDeletion.id === oneRecord.id)
    return {
      ...oneRecord,
      changed: readNextChangeTime(formerRecord ? formerRecord.changed : deletion?.lastEdit, currentTime),
      ...(deletion ? { keptAfter: deletion.deletedAt } : {})
    }
  })

  const presentIds = new Set(changedRecords.map((oneRecord) => oneRecord.id))
  const deletedRecords = formerRecords.filter((oneRecord) => !presentIds.has(oneRecord.id)).map((oneRecord) => ({
    id: oneRecord.id,
    kind,
    ...(oneRecord.cycleId ? { cycleId: oneRecord.cycleId } : {}),
    ...(oneRecord.formerIds ? { formerIds: oneRecord.formerIds } : {}),
    deletedAt: readNextChangeTime(oneRecord.changed, currentTime),
    lastEdit: oneRecord.changed
  }))
  return { records, deletedRecords }
}
