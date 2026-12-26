// The earlier period starts the user added in setup, entered one by one, each as
// a period of its own. Returns { periods, notPeriods, breaks }.

import { enterPeriodStartFromSetup } from './enterPeriodStartFromSetup.js'

export function addEarlierPeriodStartsFromSetup(cycle, startDates, cycleEntries) {
  const { periods = [], notPeriods = [], breaks = [] } = cycle
  return startDates.reduce(
    (enteredFields, oneStartDate) => enterPeriodStartFromSetup({ ...cycle, ...enteredFields }, oneStartDate, null, cycleEntries),
    { periods, notPeriods, breaks }
  )
}
