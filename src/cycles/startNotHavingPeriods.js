// The user marked a predicted period as "Not having periods": from that day on
// there is no day, phase or prediction, until a period is confirmed. Why is
// never asked. Returns { periods, breaks }.
//   - Marking a stored prediction that real periods follow: the break ends at the
//     next real one.

export function startNotHavingPeriods(cycle, predictedStartDate) {
  const periods = cycle.periods || []
  const nextRealPeriod = periods.find((onePeriod) => !onePeriod.isPredicted && onePeriod.startDate > predictedStartDate)
  const endDate = nextRealPeriod ? nextRealPeriod.startDate : null
  return {
    periods: periods.filter((onePeriod) => !(onePeriod.isPredicted && onePeriod.startDate >= predictedStartDate
      && (endDate === null || onePeriod.startDate < endDate))),
    breaks: (cycle.breaks || []).concat([{ startDate: predictedStartDate, endDate }])
  }
}
