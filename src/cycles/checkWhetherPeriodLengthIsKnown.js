// Whether it is known how long a period lasted: the user set its last day, or it
// is over and more than a start day was entered.

import { checkWhetherDateSpansTouch } from './checkWhetherDateSpansTouch.js'

export function checkWhetherPeriodLengthIsKnown(period, todayDate) {
  if (period.endIsSetByUser) return true
  const mayStillGoOn = checkWhetherDateSpansTouch(period, { startDate: todayDate, endDate: todayDate })
  const onlyStartIsKnown = period.startIsSetByUser && period.startDate === period.endDate
  return !mayStillGoOn && !onlyStartIsKnown
}
