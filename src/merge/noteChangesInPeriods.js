// Change times and IDs for the periods of a cycle. Estimates get none: they are
// worked out. So are dates found from logged flow: only what the user said counts as
// a change, and only such a period leaves a deletion record.
//   Returns { periods, deletedRecords: the new ones }.

import { checkWhetherPeriodIsReported } from './checkWhetherPeriodIsReported.js'
import { noteChangesInRecords } from './noteChangesInRecords.js'

// Where two periods overlap, the app cuts endDate and keeps the last day that the user
// entered as enteredEndDate.
function readWhatUserSaid({ startDate, endDate, enteredEndDate = endDate, ...otherFields }) {
  return {
    ...otherFields,
    ...(otherFields.startIsSetByUser ? { startDate } : {}),
    ...(otherFields.endIsSetByUser ? { endDate: enteredEndDate } : {})
  }
}

export function noteChangesInPeriods({ cycleId, formerPeriods, changedPeriods, currentTime, generateIdentifier }) {
  const formerKnownPeriods = formerPeriods.filter((onePeriod) => !onePeriod.isPredicted)
  const periodsWithIds = changedPeriods.map((onePeriod) => (onePeriod.isPredicted || onePeriod.id ? onePeriod : { ...onePeriod, id: generateIdentifier() }))
  const { records, deletedRecords } = noteChangesInRecords({
    kind: 'period', formerRecords: formerKnownPeriods, changedRecords: periodsWithIds.filter((onePeriod) => !onePeriod.isPredicted),
    formerDeletedRecords: [], readContent: readWhatUserSaid, currentTime
  })
  const notedPeriods = new Map(records.map((onePeriod) => [onePeriod.id, onePeriod]))
  const deletedIds = new Set(formerKnownPeriods.filter(checkWhetherPeriodIsReported).map((onePeriod) => onePeriod.id))
  return {
    periods: periodsWithIds.map((onePeriod) => notedPeriods.get(onePeriod.id) || onePeriod),
    deletedRecords: deletedRecords.filter((oneDeletion) => deletedIds.has(oneDeletion.id)).map((oneDeletion) => ({ ...oneDeletion, cycleId }))
  }
}
