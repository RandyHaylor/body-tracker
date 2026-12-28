// Everything the user reported in the cycles: symptoms, "Not having periods", periods
// she said something about, and "I did not have a period". What the app found or
// estimated is not in it.
// Returns [{ kind: 'cycleSymptom' | 'notHavingPeriods' | 'period' | 'break', id, cycleId, record }].

import notHavingPeriods from '../policy/notHavingPeriods.json' with { type: 'json' }
import { checkWhetherPeriodIsReported } from './checkWhetherPeriodIsReported.js'

export function listCycleRecords({ userCycles, removedCycles, cycleEntries }) {
  const symptoms = (cycleEntries || []).map((record) => ({
    kind: record.item === notHavingPeriods.item ? 'notHavingPeriods' : 'cycleSymptom', id: record.id, cycleId: record.cycleId, record
  }))
  return symptoms.concat((userCycles || []).concat(removedCycles || []).flatMap(({ id: cycleId, periods = [], breaks = [] }) => [
    ...periods.filter(checkWhetherPeriodIsReported).map((record) => ({ kind: 'period', id: record.id, cycleId, record })),
    ...breaks.map((record) => ({ kind: 'break', id: record.id, cycleId, record }))
  ]))
}
