// After a merge: what the app does on one device when a period is entered, for the
// periods that came from the other one.
//   - "Not having periods" ends where the first period starts that was reported or found
//     after it, and is as it was entered if there is none. One whose first day is the
//     start of such a period goes.
//   - "I did not have a period" goes if a period starts in its days.
//   cycle: merged, its periods worked out
// Returns { breaks, cycleEntries }.

import { attachRecordedBreaks } from '../cycles/attachRecordedBreaks.js'
import { findRecordedBreakOnDate } from '../cycles/findRecordedBreakOnDate.js'
import { endNotHavingPeriodsOnDate } from '../cycles/endNotHavingPeriodsOnDate.js'
import notHavingPeriods from '../policy/notHavingPeriods.json' with { type: 'json' }

export function fitReportedBreaksToPeriods(cycle, cycleEntries) {
  const knownPeriods = (cycle.periods || []).filter((onePeriod) => !onePeriod.isPredicted)
    .sort((leftPeriod, rightPeriod) => (leftPeriod.startDate < rightPeriod.startDate ? -1 : 1))

  function fitEntry(oneEntry) {
    if (oneEntry.item !== notHavingPeriods.item || oneEntry.cycleId !== cycle.id) return [oneEntry]
    const { enteredUntil = oneEntry.until, ...otherFields } = oneEntry
    const enteredEntry = { ...otherFields, until: enteredUntil }
    const enteredCycle = attachRecordedBreaks({ id: cycle.id }, [enteredEntry])
    const endingPeriod = knownPeriods.find((onePeriod) => onePeriod.changed > oneEntry.changed && findRecordedBreakOnDate(enteredCycle, onePeriod.startDate))
    return endingPeriod ? endNotHavingPeriodsOnDate([enteredEntry], cycle.id, endingPeriod.startDate) : [enteredEntry]
  }
  return {
    breaks: (cycle.breaks || []).filter(({ startDate, endDate }) => !knownPeriods.some((onePeriod) => onePeriod.startDate >= startDate && onePeriod.startDate < endDate)),
    cycleEntries: cycleEntries.flatMap(fitEntry)
  }
}
