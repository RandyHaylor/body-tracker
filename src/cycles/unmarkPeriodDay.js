// Takes one day out of the period days because it becomes a spotting day. The first day
// moves the start on by one; any other one ends the period before it (see togglePeriodDay).

import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { togglePeriodDay } from './togglePeriodDay.js'

export function unmarkPeriodDay(periods, calendarDate) {
  const startingPeriod = periods.find((onePeriod) => onePeriod.startDate === calendarDate && onePeriod.endDate > calendarDate)
  if (!startingPeriod) return togglePeriodDay(periods, calendarDate)
  return periods.map((onePeriod) => (onePeriod === startingPeriod
    ? { ...onePeriod, startDate: addCalendarDaysToDateString(calendarDate, 1), startIsSetByUser: true } : onePeriod))
}
