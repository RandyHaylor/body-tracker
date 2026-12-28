// The first days of periods the user entered in setup, the last one and earlier
// ones. Each is a period of its own, exactly as entered, however close to another
// (user, 2026-12-27: the user is asked about those). A day that starts a known period
// already changes nothing. Returns { periods, breaks, cycleEntries }.

import { setPeriodDatesByUser } from './setPeriodDatesByUser.js'

export function enterPeriodStartsFromSetup(cycle, startDates, cycleEntries) {
  const { periods = [], breaks = [] } = cycle
  return [...startDates].sort().reduce((enteredFields, startDate) => {
    if (enteredFields.periods.some((onePeriod) => !onePeriod.isPredicted && onePeriod.startDate === startDate)) return enteredFields
    const changedFields = setPeriodDatesByUser({ ...cycle, ...enteredFields }, null, { startDate, endDate: null }, enteredFields.cycleEntries)
    return { periods: changedFields.periods, breaks: changedFields.breaks, cycleEntries: changedFields.cycleEntries }
  }, { periods, breaks, cycleEntries })
}
