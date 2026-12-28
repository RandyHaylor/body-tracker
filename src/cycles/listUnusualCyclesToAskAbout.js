// After the user entered start dates, any number at once: every new cycle to ask
// about, oldest first (see findUnusualCycleToAskAbout). With no period known before,
// the usual length entered in setup is what they are compared with.
//   cycleBefore: the cycle before the change

import { findUnusualCycleToAskAbout } from './findUnusualCycleToAskAbout.js'
import { listNeighborPeriods } from './listNeighborPeriods.js'

export function listUnusualCyclesToAskAbout(cycleBefore, cycle) {
  const periodsBefore = (cycleBefore.periods || []).length > 0 ? cycleBefore.periods : (cycle.periods || []).slice(0, 1)
  return listNeighborPeriods(cycleBefore, cycle)
    .filter((onePair) => onePair.isNew)
    .map(({ laterPeriod }) => findUnusualCycleToAskAbout({ ...cycle, periods: periodsBefore }, cycle, laterPeriod.startDate))
    .filter(Boolean)
}
