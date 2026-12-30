// Today in one line: the day, the phase and when the next period is expected. One star at
// its end says that it is an estimate: the phases always are (user, 2026-12-29). Empty if
// nothing is known.
//   cycleStatus: see estimateMenstrualCycleStatusForDate

import { countCalendarDaysBetweenDateStrings } from '../../../cycles/countCalendarDaysBetweenDateStrings.js'

export function describeCycleToday(cycleStatus, todayDate, cycleWords) {
  const { isNotHavingPeriods, dayOfCycle, phaseType, nextPeriodEarliestDate, nextPeriodLatestDate } = cycleStatus
  if (isNotHavingPeriods) return cycleWords.notHavingPeriods
  if (!dayOfCycle) return ''
  const dayText = 'Day ' + dayOfCycle + (phaseType ? ' - ' + cycleWords[phaseType] : '')
  if (!nextPeriodEarliestDate) return dayText + (phaseType ? '*' : '')
  const earliestDays = Math.max(0, countCalendarDaysBetweenDateStrings(todayDate, nextPeriodEarliestDate))
  const latestDays = countCalendarDaysBetweenDateStrings(todayDate, nextPeriodLatestDate)
  const daysText = earliestDays === latestDays ? String(latestDays) : earliestDays + '–' + latestDays
  return dayText + ' · ' + cycleWords.period + ' in ' + daysText + (latestDays === 1 && earliestDays === latestDays ? ' day*' : ' days*')
}
