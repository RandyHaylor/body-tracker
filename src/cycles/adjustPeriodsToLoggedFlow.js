// Keeps the found dates of stored periods in line with the logged flow. Returns
// new period records, oldest first:
//   { startDate, endDate, startIsSetByUser, endIsSetByUser, isPredicted?,
//     isOutlier? }
//   - A date the user set never moves.
//   - A found date follows the flow: it moves out when flow goes on, and in when
//     that flow is deleted. A period with no flow left and no date set by the
//     user is dropped.
//   - A start the user entered without any flow logged takes in flow within the
//     usual period length: unlogged days in between are not flow-free days.
//   - A stored prediction stays as it is, until flow is logged on it: then it is
//     a real period. It goes when no known period follows it any more.
// Never adds a period.

import { addCalendarDaysToDateString } from './addCalendarDaysToDateString.js'
import { checkWhetherDateSpansTouch } from './checkWhetherDateSpansTouch.js'
import { keepPeriodsApart } from './keepPeriodsApart.js'

function adjustOnePeriod(period, availableFlowDates, usualPeriodLengthDays) {
  const { startIsSetByUser, endIsSetByUser, isPredicted, ...otherFields } = period
  let { startDate, endDate } = period
  const flowDatesInside = availableFlowDates.filter((oneDate) => oneDate >= startDate && oneDate <= endDate)
  if (isPredicted && flowDatesInside.length === 0) {
    const touchingDates = availableFlowDates.filter((oneDate) => checkWhetherDateSpansTouch(period, { startDate: oneDate, endDate: oneDate }))
    if (touchingDates.length === 0) return period
    startDate = touchingDates[0]
    endDate = touchingDates[touchingDates.length - 1]
    flowDatesInside.push(...touchingDates)
  }
  if (flowDatesInside.length === 0 && !startIsSetByUser && !endIsSetByUser) return null

  if (!startIsSetByUser && flowDatesInside.length > 0) startDate = flowDatesInside[0]
  if (!endIsSetByUser) {
    if (flowDatesInside.length > 0) {
      endDate = flowDatesInside[flowDatesInside.length - 1]
    } else {
      endDate = startDate
      const usualEndDate = addCalendarDaysToDateString(startDate, (usualPeriodLengthDays || 1) - 1)
      const firstFlowDate = availableFlowDates.find((oneDate) => oneDate > startDate && oneDate <= usualEndDate)
      if (firstFlowDate) endDate = firstFlowDate
    }
    for (const oneDate of availableFlowDates) {
      if (oneDate > endDate && checkWhetherDateSpansTouch({ startDate, endDate }, { startDate: oneDate, endDate: oneDate })) endDate = oneDate
    }
  }
  if (!startIsSetByUser) {
    for (const oneDate of [...availableFlowDates].reverse()) {
      if (oneDate < startDate && checkWhetherDateSpansTouch({ startDate, endDate }, { startDate: oneDate, endDate: oneDate })) startDate = oneDate
    }
  }
  return { ...otherFields, startDate, endDate, startIsSetByUser, endIsSetByUser }
}

export function adjustPeriodsToLoggedFlow(periods, flowDates, usualPeriodLengthDays) {
  const sortByStart = (leftPeriod, rightPeriod) => (leftPeriod.startDate < rightPeriod.startDate ? -1 : 1)
  const adjustedPeriods = [...(periods || [])].sort(sortByStart)
  for (let periodIndex = 0; periodIndex < adjustedPeriods.length; periodIndex++) {
    const nextPeriod = adjustedPeriods.slice(periodIndex + 1).find((onePeriod) => !onePeriod.isPredicted)
    // Flow inside another period belongs to that one, and flow from the next start on
    // to the next one.
    const availableFlowDates = flowDates.filter((oneDate) => (!nextPeriod || oneDate < nextPeriod.startDate) && !adjustedPeriods.some(
      (otherPeriod, otherIndex) => otherPeriod && otherIndex !== periodIndex
        && oneDate >= otherPeriod.startDate && oneDate <= otherPeriod.endDate
    ))
    adjustedPeriods[periodIndex] = adjustOnePeriod(adjustedPeriods[periodIndex], availableFlowDates, usualPeriodLengthDays)
  }
  const keptPeriods = keepPeriodsApart(adjustedPeriods.filter(Boolean))
  while (keptPeriods.length > 0 && keptPeriods[keptPeriods.length - 1].isPredicted) keptPeriods.pop()
  return keptPeriods
}
