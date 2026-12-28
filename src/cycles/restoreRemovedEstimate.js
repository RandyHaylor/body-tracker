// The user takes back that an estimated period was removed. One between two known
// periods is stored, so the estimates of that gap are worked out again; one still to
// come is worked out every time anyway. Returns { periods, removedPredictions }.

import { estimatePeriodsInGap } from './estimatePeriodsInGap.js'
import { keepPeriodsApart } from './keepPeriodsApart.js'

export function restoreRemovedEstimate(cycle, estimatedStartDate) {
  const periods = cycle.periods || []
  const removedPredictions = (cycle.removedPredictions || []).filter((oneDate) => oneDate !== estimatedStartDate)
  const knownPeriods = periods.filter((onePeriod) => !onePeriod.isPredicted)
  const periodsUpToGap = knownPeriods.filter((onePeriod) => onePeriod.startDate <= estimatedStartDate)
  const laterPeriod = knownPeriods.find((onePeriod) => onePeriod.startDate > estimatedStartDate)
  if (periodsUpToGap.length === 0 || !laterPeriod) return { periods, removedPredictions }

  const isInGap = ({ startDate }) => startDate > periodsUpToGap.at(-1).startDate && startDate < laterPeriod.startDate
  if ((cycle.breaks || []).some(isInGap)) return { periods, removedPredictions }
  const estimates = estimatePeriodsInGap(periodsUpToGap, laterPeriod.startDate, { ...cycle, removedPredictions })
  return {
    periods: keepPeriodsApart(periods.filter((onePeriod) => !(onePeriod.isPredicted && isInGap(onePeriod))).concat(estimates)),
    removedPredictions
  }
}
