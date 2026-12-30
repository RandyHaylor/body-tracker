// The first days of periods the person entered in setup. Each is a period day, exactly as
// entered. How long it lasted is not known: until the person marks its days, it is shown
// as long as their periods usually are. A day inside a known period changes nothing.
// Returns { periods }.

export function enterPeriodStartsFromSetup(cycle, startDates) {
  const periods = [...new Set(startDates)].sort().reduce((knownPeriods, startDate) => (
    knownPeriods.some((onePeriod) => onePeriod.startDate <= startDate && startDate <= onePeriod.endDate)
      ? knownPeriods
      : knownPeriods.concat([{ startDate, endDate: startDate, startIsSetByUser: true, endIsSetByUser: false }])
  ), cycle.periods || [])
  return { periods: [...periods].sort((leftPeriod, rightPeriod) => leftPeriod.startDate.localeCompare(rightPeriod.startDate)) }
}
