// Change times for the cycles: one for each setting (see readCycleSettings.js), and
// those of its periods. Whether a cycle was removed
// with its data kept counts as one of its settings.
//   formerUserData, changedUserData: with userCycles and removedCycles
// Returns { userCycles, removedCycles, deletedRecords: the new ones }.

import { listCyclesWithState } from './listCyclesWithState.js'
import { noteChangesInPeriods } from './noteChangesInPeriods.js'
import { readCycleSettings } from './readCycleSettings.js'
import { readNextChangeTime } from './readNextChangeTime.js'
import { writeInFixedOrder } from './writeInFixedOrder.js'

export function noteChangesInCycles(formerUserData, changedUserData, { currentTime, generateIdentifier }) {
  const formerCycles = new Map(listCyclesWithState(formerUserData).map((oneListed) => [oneListed.cycle.id, oneListed]))
  const deletedRecords = []

  function noteChangesInCycle(changedListed) {
    const { cycle } = changedListed
    const formerListed = formerCycles.get(cycle.id)
    const formerCycle = formerListed?.cycle || {}
    const readFormerTime = (fieldName) => formerCycle.fieldsChanged?.[fieldName] || cycle.createdAt
    const formerSettings = formerListed ? readCycleSettings(formerListed.cycle, formerListed.isRemoved) : new Map()
    const presentSettings = readCycleSettings(cycle, changedListed.isRemoved)
    const fieldsChanged = { ...cycle.fieldsChanged }
    for (const fieldName of formerListed ? new Set([...formerSettings.keys(), ...presentSettings.keys()]) : []) {
      const isChanged = writeInFixedOrder(formerSettings.get(fieldName)) !== writeInFixedOrder(presentSettings.get(fieldName))
      const comesFromElsewhere = fieldsChanged[fieldName] !== formerCycle.fieldsChanged?.[fieldName]
      if (isChanged && !comesFromElsewhere) fieldsChanged[fieldName] = readNextChangeTime(readFormerTime(fieldName), currentTime)
    }

    const notedPeriods = noteChangesInPeriods({
      cycleId: cycle.id, formerPeriods: formerCycle.periods || [], changedPeriods: cycle.periods || [], currentTime, generateIdentifier
    })
    deletedRecords.push(...notedPeriods.deletedRecords)
    // Only a removal can leave something to ask about.
    const { notSeenAtRemoval, ...otherFields } = cycle
    const keepsQuestion = notSeenAtRemoval && changedListed.isRemoved
    return { ...otherFields, ...(keepsQuestion ? { notSeenAtRemoval } : {}), fieldsChanged, periods: notedPeriods.periods }
  }

  const { userCycles = [] } = changedUserData
  const changedCycles = listCyclesWithState(changedUserData)
  const notedCycles = changedCycles.map(noteChangesInCycle)

  // What went into another cycle was not deleted.
  const presentIds = new Set(notedCycles.flatMap(({ id: cycleId, periods }) => [cycleId, ...periods.map((oneRecord) => oneRecord.id)]))
  for (const { cycle } of formerCycles.values()) {
    if (presentIds.has(cycle.id)) continue
    const lastEdit = [cycle.createdAt, ...Object.values(cycle.fieldsChanged || {})].filter(Boolean).sort().at(-1)
    const buildDeletionOfPeriod = ({ id, changed }) => ({ id, kind: 'period', cycleId: cycle.id, deletedAt: readNextChangeTime(changed, currentTime), lastEdit: changed })
    deletedRecords.push(
      { id: cycle.id, kind: 'cycle', ...(cycle.formerIds ? { formerIds: cycle.formerIds } : {}), deletedAt: readNextChangeTime(lastEdit, currentTime), lastEdit },
      ...(cycle.periods || []).filter((onePeriod) => !presentIds.has(onePeriod.id)).map(buildDeletionOfPeriod)
    )
  }
  return { userCycles: notedCycles.slice(0, userCycles.length), removedCycles: notedCycles.slice(userCycles.length), deletedRecords }
}
