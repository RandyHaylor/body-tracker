// What a tap on a day means for the period days (user, 2026-12-29). A period is the
// days the person marked, always one unbroken range; the first day is its start.
//   - A marked day goes, and so do the days after it in that period.
//   - Another day fills in every day from the start of the period before it, if it is
//     within the normal length of a period (see policy) or right after its last day.
//   - Else, close enough before a period, it is that period's new first day.
//   - Else it is a period of its own. The person sees that nothing was filled in.
// Periods that touch are one.
//   periods: [{ id?, startDate, endDate, startIsSetByUser, endIsSetByUser }], oldest first
// Returns the new periods; the ones given stay as they are.

import { loadMenstrualCyclePolicyRuleValuesById } from '../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'

// With the 1st as the start, the 8th fills in and the 9th does not.
const checkWhetherIsClose = (startDate, laterDate) => (
  countCalendarDaysBetweenDateStrings(startDate, laterDate) < loadMenstrualCyclePolicyRuleValuesById('menstrual.period.normalMaximumLengthDays').days
)

function joinTouchingPeriods(periods) {
  const joinedPeriods = []
  for (const onePeriod of [...periods].sort((leftPeriod, rightPeriod) => leftPeriod.startDate.localeCompare(rightPeriod.startDate))) {
    const lastPeriod = joinedPeriods.at(-1)
    if (!lastPeriod || onePeriod.startDate > addCalendarDaysToDateString(lastPeriod.endDate, 1)) joinedPeriods.push(onePeriod)
    else if (onePeriod.endDate > lastPeriod.endDate) joinedPeriods[joinedPeriods.length - 1] = { ...lastPeriod, endDate: onePeriod.endDate, endIsSetByUser: onePeriod.endIsSetByUser }
  }
  return joinedPeriods
}

export function togglePeriodDay(periods, tappedDate) {
  const replacePeriod = (formerPeriod, changedDates) => joinTouchingPeriods(periods.map((onePeriod) => (
    onePeriod === formerPeriod ? { ...onePeriod, ...changedDates, startIsSetByUser: true, endIsSetByUser: true } : onePeriod
  )))

  const markedPeriod = periods.find(({ startDate, endDate }) => startDate <= tappedDate && tappedDate <= endDate)
  if (markedPeriod) {
    return markedPeriod.startDate === tappedDate
      ? periods.filter((onePeriod) => onePeriod !== markedPeriod)
      : replacePeriod(markedPeriod, { endDate: addCalendarDaysToDateString(tappedDate, -1) })
  }

  const periodBefore = periods.filter((onePeriod) => onePeriod.endDate < tappedDate).at(-1)
  if (periodBefore && (checkWhetherIsClose(periodBefore.startDate, tappedDate) || addCalendarDaysToDateString(periodBefore.endDate, 1) === tappedDate)) {
    return replacePeriod(periodBefore, { endDate: tappedDate })
  }
  const periodAfter = periods.find((onePeriod) => onePeriod.startDate > tappedDate)
  if (periodAfter && checkWhetherIsClose(tappedDate, periodAfter.startDate)) return replacePeriod(periodAfter, { startDate: tappedDate })
  return joinTouchingPeriods(periods.concat([{ startDate: tappedDate, endDate: tappedDate, startIsSetByUser: true, endIsSetByUser: true }]))
}
