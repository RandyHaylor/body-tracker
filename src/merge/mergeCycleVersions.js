// Two versions of one cycle: of each setting, the one changed later stays. One that
// was never changed gives way to one that was. What was reported in it is merged in
// mergeCycles.js.
//   oneSide, otherSide: { cycle, isRemoved, records: reported in it on that side }
// If the cycle was removed with its data kept, notSeenAtRemoval gets the IDs of what
// was reported or changed without the removing device knowing: the user is asked.
// Returns { cycle, isRemoved }, the cycle without periods and breaks.

import { mergeSettings } from './mergeSettings.js'
import { readCycleSettings } from './readCycleSettings.js'
import { readLatestKeptAfter } from './readLatestKeptAfter.js'
import { writeCycleSettings } from './writeCycleSettings.js'

// A new cycle is tracked from its start, so that a removal before it does not count.
const readTime = ({ cycle }, settingName) => cycle.fieldsChanged?.[settingName] || (settingName === 'isRemoved' ? cycle.createdAt : '')

function listIdsNotSeen(removingSide, otherSide) {
  const seenTimes = new Map(removingSide.records.map((oneRecord) => [oneRecord.id, oneRecord.changed]))
  return otherSide.records.filter(({ id, changed }) => !seenTimes.has(id) || changed > seenTimes.get(id)).map((oneRecord) => oneRecord.id)
}

export function mergeCycleVersions(oneSide, otherSide) {
  const bothSides = [oneSide, otherSide]
  const { settings, times } = mergeSettings(...bothSides.map((oneSideOfTwo) => ({
    settings: readCycleSettings(oneSideOfTwo.cycle, oneSideOfTwo.isRemoved),
    readTime: (settingName) => readTime(oneSideOfTwo, settingName),
    timedNames: Object.keys(oneSideOfTwo.cycle.fieldsChanged || {})
  })))
  const wereTwoCycles = oneSide.cycle.createdAt !== otherSide.cycle.createdAt
  const fieldsChanged = Object.fromEntries(Object.entries(times)
    .filter(([settingName]) => wereTwoCycles || bothSides.some(({ cycle }) => cycle.fieldsChanged?.[settingName])))

  const { isRemoved, cycleFields } = writeCycleSettings(settings)
  const removedTime = bothSides.map((oneSideOfTwo) => readTime(oneSideOfTwo, 'isRemoved')).sort().at(-1)
  const knowsRemoval = (oneSideOfTwo) => oneSideOfTwo.isRemoved && readTime(oneSideOfTwo, 'isRemoved') === removedTime
  const idsNotSeen = !isRemoved ? [] : bothSides.flatMap((oneSideOfTwo, sideIndex) => (knowsRemoval(oneSideOfTwo)
    ? oneSideOfTwo.cycle.notSeenAtRemoval || []
    : listIdsNotSeen(bothSides[1 - sideIndex], oneSideOfTwo)))

  const { id, createdFromPreset, formerIds } = oneSide.cycle
  return {
    isRemoved,
    cycle: {
      id,
      ...(createdFromPreset ? { createdFromPreset } : {}),
      createdAt: bothSides.map(({ cycle }) => cycle.createdAt).sort()[0],
      ...cycleFields,
      ...(formerIds ? { formerIds } : {}),
      ...readLatestKeptAfter(oneSide.cycle, otherSide.cycle),
      ...(idsNotSeen.length > 0 ? { notSeenAtRemoval: [...new Set(idsNotSeen)].sort() } : {}),
      fieldsChanged
    }
  }
}
