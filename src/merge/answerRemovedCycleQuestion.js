// What the answer about a removed cycle changes (see answerMergeQuestion.js).
//   Keep:   the cycle is tracked again, with what was asked about. If another one was
//           set up since, only that goes into it.
//   Delete: the cycle goes, with what was asked about. If its data was kept when it was
//           removed, it stays removed, and all of it is kept.
// Returns the fields of the user data to replace.

import { removeCycleFromUserData } from '../cycles/removeCycleFromUserData.js'
import { checkWhetherPeriodIsReported } from './checkWhetherPeriodIsReported.js'
import { readNextChangeTime } from './readNextChangeTime.js'

const readArrayOrEmpty = (maybeArray) => (Array.isArray(maybeArray) ? maybeArray : [])

export function answerRemovedCycleQuestion(userData, { id: cycleId, dataWasKept }, answer, currentTime) {
  const userCycles = readArrayOrEmpty(userData.userCycles)
  const removedCycles = readArrayOrEmpty(userData.removedCycles)
  if (answer === 'delete') {
    if (!dataWasKept) return removeCycleFromUserData(userData, cycleId, true)
    // Removed once more, now knowing what was asked about.
    return {
      removedCycles: removedCycles.map((oneCycle) => {
        if (oneCycle.id !== cycleId) return oneCycle
        const { notSeenAtRemoval, ...otherFields } = oneCycle
        return { ...otherFields, fieldsChanged: { ...oneCycle.fieldsChanged, isRemoved: readNextChangeTime(oneCycle.fieldsChanged?.isRemoved, currentTime) } }
      })
    }
  }

  const deletionTimes = new Map(readArrayOrEmpty(userData.deletedRecords).map((oneDeletion) => [oneDeletion.id, oneDeletion.deletedAt]))
  const keep = (oneRecord) => (deletionTimes.has(oneRecord.id) ? { ...oneRecord, keptAfter: deletionTimes.get(oneRecord.id) } : oneRecord)
  const trackedCycle = userCycles.find((oneCycle) => oneCycle.id !== cycleId)
  const cycleEntries = readArrayOrEmpty(userData.cycleEntries).map((oneSymptom) => (oneSymptom.cycleId === cycleId
    ? { ...keep(oneSymptom), cycleId: trackedCycle ? trackedCycle.id : cycleId }
    : oneSymptom))
  const isOther = (oneCycle) => oneCycle.id !== cycleId
  const { waitsForAnswer, ...askedCycle } = keep(userCycles.concat(removedCycles).find((oneCycle) => oneCycle.id === cycleId))
  const [keptPeriods, keptBreaks] = [askedCycle.periods, askedCycle.breaks].map((records) => readArrayOrEmpty(records).map(keep))
  if (!trackedCycle) {
    return {
      cycleEntries, removedCycles: removedCycles.filter(isOther),
      userCycles: userCycles.filter(isOther).concat([{ ...askedCycle, periods: keptPeriods, breaks: keptBreaks }])
    }
  }
  // Going into another cycle is a change of the record.
  const moveInto = (presentRecords, movedRecords) => readArrayOrEmpty(presentRecords)
    .concat(movedRecords.map(({ changed, ...oneRecord }) => oneRecord))
    .sort((leftRecord, rightRecord) => (leftRecord.startDate < rightRecord.startDate ? -1 : 1))
  return {
    cycleEntries, removedCycles: removedCycles.filter(isOther),
    userCycles: userCycles.filter(isOther).map((oneCycle) => (oneCycle === trackedCycle
      ? { ...oneCycle, periods: moveInto(oneCycle.periods, keptPeriods.filter(checkWhetherPeriodIsReported)), breaks: moveInto(oneCycle.breaks, keptBreaks) }
      : oneCycle))
  }
}
