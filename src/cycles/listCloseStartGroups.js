// Known periods whose start dates are so close that the time between them does not
// count as a cycle. Dates linked one after the other are one group, however many
// days it spans (user, 2026-12-27). Returns the groups, [[period, ...]], oldest first.

import { countCalendarDaysBetweenDateStrings } from './countCalendarDaysBetweenDateStrings.js'
import { readAcceptedCycleLengths } from './readAcceptedCycleLengths.js'

export function listCloseStartGroups(periods, cycle) {
  const { minimumDays } = readAcceptedCycleLengths(cycle)
  const knownPeriods = (periods || []).filter((onePeriod) => !onePeriod.isPredicted)
    .sort((leftPeriod, rightPeriod) => leftPeriod.startDate.localeCompare(rightPeriod.startDate))
  const linkedGroups = []
  for (const onePeriod of knownPeriods) {
    const lastGroup = linkedGroups.at(-1)
    const isLinked = lastGroup && countCalendarDaysBetweenDateStrings(lastGroup.at(-1).startDate, onePeriod.startDate) < minimumDays
    if (isLinked) lastGroup.push(onePeriod)
    else linkedGroups.push([onePeriod])
  }
  return linkedGroups.filter((oneGroup) => oneGroup.length > 1)
}
