// Change times for the entries of the cycles. What the app does to them when a period is
// marked is no change by the user, and is worked out again on each device: it ends "Not
// having periods" where a period starts (enteredUntil has the end that was entered), and
// one whose first day is the start of a period goes.
// Returns { cycleEntries, deletedRecords: the new ones }.

import { convertIsoTimestampToLocalCalendarDateString } from '../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import notHavingPeriods from '../policy/notHavingPeriods.json' with { type: 'json' }
import { noteChangesInRecords } from './noteChangesInRecords.js'

function readEnteredContent({ enteredUntil, until, ...enteredFields }) {
  return { ...enteredFields, until: enteredUntil === undefined ? until : enteredUntil }
}

export function noteChangesInCycleSymptoms(formerUserData, changedUserData, { formerDeletedRecords, currentTime }) {
  const formerSymptoms = formerUserData.cycleEntries || []
  const { records, deletedRecords } = noteChangesInRecords({
    kind: 'cycleSymptom', formerRecords: formerSymptoms, changedRecords: changedUserData.cycleEntries || [],
    formerDeletedRecords, currentTime, readContent: readEnteredContent
  })
  const formerById = new Map(formerSymptoms.map((oneSymptom) => [oneSymptom.id, oneSymptom]))

  const presentCycles = (changedUserData.userCycles || []).concat(changedUserData.removedCycles || [])
  function checkWhetherPeriodReplacedIt({ id: symptomId, cycleId }) {
    const { item, when } = formerById.get(symptomId)
    return item === notHavingPeriods.item && presentCycles.some((oneCycle) => oneCycle.id === cycleId && (oneCycle.periods || [])
      .some((onePeriod) => onePeriod.startDate === convertIsoTimestampToLocalCalendarDateString(when)))
  }
  return { cycleEntries: records, deletedRecords: deletedRecords.filter((oneDeletion) => !checkWhetherPeriodReplacedIt(oneDeletion)) }
}
