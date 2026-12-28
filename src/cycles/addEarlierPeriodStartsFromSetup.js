// The earlier period starts the user added in setup, entered one by one, each as
// a period of its own. Returns { periods, breaks, cycleEntries }.

import { enterPeriodStartFromSetup } from './enterPeriodStartFromSetup.js'

export function addEarlierPeriodStartsFromSetup(cycle, startDates, cycleEntries) {
  const { periods = [], breaks = [] } = cycle
  return startDates.reduce(
    (enteredFields, oneStartDate) => enterPeriodStartFromSetup({ ...cycle, ...enteredFields }, oneStartDate, null, enteredFields.cycleEntries),
    { periods, breaks, cycleEntries }
  )
}
