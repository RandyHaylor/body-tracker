// Change times and IDs for the periods of a cycle, all marked by the user.
//   Returns { periods, deletedRecords: the new ones }.

import { noteChangesInRecords } from './noteChangesInRecords.js'

export function noteChangesInPeriods({ cycleId, formerPeriods, changedPeriods, currentTime, generateIdentifier }) {
  const { records, deletedRecords } = noteChangesInRecords({
    kind: 'period', formerRecords: formerPeriods,
    changedRecords: changedPeriods.map((onePeriod) => (onePeriod.id ? onePeriod : { ...onePeriod, id: generateIdentifier() })),
    formerDeletedRecords: [], readContent: (onePeriod) => onePeriod, currentTime
  })
  return { periods: records, deletedRecords: deletedRecords.map((oneDeletion) => ({ ...oneDeletion, cycleId })) }
}
