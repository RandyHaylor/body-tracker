// The first group of start dates close together (see listCloseStartGroups) that the
// user has not answered yet. An answer holds until another date joins the group.
// Returns null, or { periods, periodBefore|null, periodAfter|null, minimumDays }.
//   cycle.closeStartDatesKept: the answers, each the start dates of one group
//                              joined by commas

import { listCloseStartGroups } from './listCloseStartGroups.js'
import { readAcceptedCycleLengths } from './readAcceptedCycleLengths.js'

// The same day can be there twice, so each date is matched once.
function checkWhetherIsAnswered(closePeriods, keptAnswer) {
  const answeredDates = keptAnswer.split(',')
  return closePeriods.every(({ startDate }) => {
    const dateIndex = answeredDates.indexOf(startDate)
    if (dateIndex >= 0) answeredDates.splice(dateIndex, 1)
    return dateIndex >= 0
  })
}

export function findCloseStartsToAskAbout(cycle) {
  const keptAnswers = cycle.closeStartDatesKept || []
  const closePeriods = listCloseStartGroups(cycle.periods, cycle)
    .find((oneGroup) => !keptAnswers.some((oneAnswer) => checkWhetherIsAnswered(oneGroup, oneAnswer)))
  if (!closePeriods) return null
  const knownPeriods = cycle.periods.filter((onePeriod) => !onePeriod.isPredicted)
  return {
    periods: closePeriods,
    periodBefore: knownPeriods.findLast((onePeriod) => onePeriod.startDate < closePeriods[0].startDate) || null,
    periodAfter: knownPeriods.find((onePeriod) => onePeriod.startDate > closePeriods.at(-1).startDate) || null,
    minimumDays: readAcceptedCycleLengths(cycle).minimumDays
  }
}
