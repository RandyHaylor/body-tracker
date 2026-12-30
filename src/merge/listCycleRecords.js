// Everything the user reported in the cycles: symptoms, "Not having periods", and the
// periods they marked.
// Returns [{ kind: 'cycleSymptom' | 'notHavingPeriods' | 'period', id, cycleId, record }].

import notHavingPeriods from '../policy/notHavingPeriods.json' with { type: 'json' }

export function listCycleRecords({ userCycles, removedCycles, cycleEntries }) {
  const symptoms = (cycleEntries || []).map((record) => ({
    kind: record.item === notHavingPeriods.item ? 'notHavingPeriods' : 'cycleSymptom', id: record.id, cycleId: record.cycleId, record
  }))
  return symptoms.concat((userCycles || []).concat(removedCycles || []).flatMap(({ id: cycleId, periods = [] }) => (
    periods.map((record) => ({ kind: 'period', id: record.id, cycleId, record }))
  )))
}
