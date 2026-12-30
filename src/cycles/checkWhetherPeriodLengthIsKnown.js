// Whether it is known how long a period lasted: the person marked its days, and it is over.
// A start from setup alone says nothing about it.

import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'

export function checkWhetherPeriodLengthIsKnown(period, todayDate) {
  return Boolean(period.endIsSetByUser) && period.endDate < addCalendarDaysToDateString(todayDate, -1)
}
