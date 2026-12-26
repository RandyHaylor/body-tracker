// The user said this was not a period. Its bleeding stays logged and is never
// asked about again. Predictions kept only because of it go too, and a break it
// ended goes on. Returns { periods, notPeriods, breaks }.

export function rejectPeriod(cycle, rejectedPeriod) {
  const periods = (cycle.periods || []).filter((onePeriod) => onePeriod !== rejectedPeriod)
  while (periods.length > 0 && periods[periods.length - 1].isPredicted) periods.pop()
  return {
    periods,
    notPeriods: (cycle.notPeriods || []).concat([rejectedPeriod]),
    breaks: (cycle.breaks || []).map(
      (oneBreak) => (oneBreak.endDate === rejectedPeriod.startDate ? { ...oneBreak, endDate: null } : oneBreak)
    )
  }
}
