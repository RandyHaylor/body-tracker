// Change times for the entries of the cycles. What the app does to them when a period
// is entered is no change by the user, and is worked out again on each device:
//   - it ends "Not having periods" where a period starts (enteredUntil has the end that
//     was entered), and one whose first day is the start of a period goes
//   - whether bleeding is part of a period has a time of its own,
//     notPartOfPeriodChanged, so that it never undoes a change of the bleeding itself
// Returns { cycleEntries, deletedRecords: the new ones }.

import { convertIsoTimestampToLocalCalendarDateString } from '../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import notHavingPeriods from '../policy/notHavingPeriods.json' with { type: 'json' }
import { noteChangesInRecords } from './noteChangesInRecords.js'
import { readNextChangeTime } from './readNextChangeTime.js'

function readEnteredContent({ isNotPartOfPeriod, notPartOfPeriodChanged, enteredUntil, until, ...enteredFields }) {
  return { ...enteredFields, until: enteredUntil === undefined ? until : enteredUntil }
}

export function noteChangesInCycleSymptoms(formerUserData, changedUserData, { formerDeletedRecords, currentTime }) {
  const formerSymptoms = formerUserData.cycleEntries || []
  const { records, deletedRecords } = noteChangesInRecords({
    kind: 'cycleSymptom', formerRecords: formerSymptoms, changedRecords: changedUserData.cycleEntries || [],
    formerDeletedRecords, currentTime, readContent: readEnteredContent
  })
  const formerById = new Map(formerSymptoms.map((oneSymptom) => [oneSymptom.id, oneSymptom]))

  function noteMark(oneSymptom) {
    const formerSymptom = formerById.get(oneSymptom.id)
    if (!formerSymptom || oneSymptom === formerSymptom) return oneSymptom
    const { notPartOfPeriodChanged: formerTime } = formerSymptom
    const { notPartOfPeriodChanged: broughtTime } = oneSymptom
    if (broughtTime !== undefined && broughtTime !== formerTime) return oneSymptom
    const isSwitched = Boolean(oneSymptom.isNotPartOfPeriod) !== Boolean(formerSymptom.isNotPartOfPeriod)
    const markTime = isSwitched ? readNextChangeTime(formerTime, currentTime) : formerTime
    return markTime === broughtTime ? oneSymptom : { ...oneSymptom, notPartOfPeriodChanged: markTime }
  }

  const presentCycles = (changedUserData.userCycles || []).concat(changedUserData.removedCycles || [])
  function checkWhetherPeriodReplacedIt({ id: symptomId, cycleId }) {
    const { item, when } = formerById.get(symptomId)
    return item === notHavingPeriods.item && presentCycles.some((oneCycle) => oneCycle.id === cycleId && (oneCycle.periods || [])
      .some((onePeriod) => !onePeriod.isPredicted && onePeriod.startDate === convertIsoTimestampToLocalCalendarDateString(when)))
  }
  return { cycleEntries: records.map(noteMark), deletedRecords: deletedRecords.filter((oneDeletion) => !checkWhetherPeriodReplacedIt(oneDeletion)) }
}
