// The basic facts at the top of a report: what a doctor asks first (user, 2026-12-30). All
// of them are between the dates of the report. Only what was recorded: nothing here says
// whether it is normal.
//   included: function that says whether a key is in the report (see buildDoctorReport)
// Returns rows [{ left, right }].

import CYCLE_ITEM_DEFINITIONS from '../policy/cycleItems.json' with { type: 'json' }
import { addCalendarDaysToDateString } from '../cycles/addCalendarDaysToDateString.js'
import { checkWhetherPeriodLengthIsKnown } from '../cycles/checkWhetherPeriodLengthIsKnown.js'
import { countCalendarDaysBetweenDateStrings } from '../cycles/countCalendarDaysBetweenDateStrings.js'
import { summarizeCycleLengths } from '../cycles/summarizeCycleLengths.js'
import { formatDayCount } from './formatDayCount.js'
import { formatDateRangeWithYear } from './formatDateRangeWithYear.js'

function describeLengths({ averageDays, shortestDays, longestDays, count }) {
  return (shortestDays === longestDays
    ? formatDayCount(shortestDays) + (count === 1 ? '' : ' each time')
    : 'average ' + averageDays + ' days, from ' + shortestDays + ' to ' + longestDays + ' days') + ' (' + count + ' counted)'
}

function describePeriod(period, todayDate) {
  const startText = 'began ' + formatDateRangeWithYear(period.startDate, period.startDate)
  const markedDays = formatDayCount(countCalendarDaysBetweenDateStrings(period.startDate, period.endDate) + 1)
  if (checkWhetherPeriodLengthIsKnown(period, todayDate)) return startText + ', ' + markedDays
  return startText + (period.endIsSetByUser ? ', ' + markedDays + ' so far' : ', length not known')
}

// Each date only once, with the last of the values given for it.
function countDaysByValue(items, startDate, endDate, readRank) {
  const rankByDate = new Map()
  for (const oneItem of items) {
    for (let calendarDate = oneItem.firstDate; calendarDate <= oneItem.lastDate; calendarDate = addCalendarDaysToDateString(calendarDate, 1)) {
      if (calendarDate >= startDate && calendarDate <= endDate) rankByDate.set(calendarDate, Math.max(rankByDate.get(calendarDate) ?? 0, readRank(oneItem)))
    }
  }
  return [...rankByDate.values()]
}

export function listBasicFacts({ cycle, cyclePhases, listedItems, cycleWords, included, startDate, endDate, todayDate }) {
  if (!cycle) return []
  const periods = (cycle.periods || []).filter((onePeriod) => onePeriod.startDate >= startDate && onePeriod.startDate <= endDate)
  const [latestPeriod, periodBefore] = [...periods].reverse()
  const { cycleLength, periodLength } = summarizeCycleLengths({ ...cycle, periods }, cyclePhases, todayDate)
  const listItemsOf = (itemName) => listedItems.filter((oneItem) => oneItem.symptomKey === 'cycle ' + itemName && !oneItem.isAbsent)
  const flowLabels = CYCLE_ITEM_DEFINITIONS.flow.choices.map(([, choiceLabel]) => choiceLabel)
  const flowRanks = countDaysByValue(listItemsOf('flow'), startDate, endDate, (oneItem) => flowLabels.indexOf(oneItem.choiceLabel))
  const flowTexts = flowLabels.map((oneLabel, rank) => [oneLabel, flowRanks.filter((oneRank) => oneRank === rank).length]).filter(([, dayCount]) => dayCount > 0)
    .map(([oneLabel, dayCount]) => oneLabel.toLowerCase() + ' on ' + formatDayCount(dayCount)).reverse()
  const spottingDayCount = countDaysByValue(listItemsOf('spotting'), startDate, endDate, () => 0).length
  const latestBreak = (cycle.recordedBreaks || []).findLast((oneBreak) => oneBreak.startDate <= endDate && (oneBreak.endDate || todayDate) >= startDate)
  const periodWord = cycleWords.period.toLowerCase()
  return [
    ...(included('periods') && latestPeriod ? [{ left: 'Last ' + periodWord, right: describePeriod(latestPeriod, todayDate) }] : []),
    ...(included('periods') && periodBefore ? [{ left: 'The one before', right: describePeriod(periodBefore, todayDate) }] : []),
    ...(included('cycleLengths') && cycleLength ? [{ left: 'Cycle length', right: describeLengths(cycleLength) }] : []),
    ...(included('periods') && periodLength ? [{ left: cycleWords.period + ' length', right: describeLengths(periodLength) }] : []),
    ...(included('cycle flow') && flowTexts.length > 0 ? [{ left: cycleWords.flow, right: flowTexts.join(', ') }] : []),
    ...(included('cycle spotting') && spottingDayCount > 0 ? [{ left: cycleWords.spotting, right: 'on ' + formatDayCount(spottingDayCount) }] : []),
    ...(included('breaks') && latestBreak ? [{
      left: cycleWords.notHavingPeriods,
      right: 'from ' + formatDateRangeWithYear(latestBreak.startDate, latestBreak.startDate) + (latestBreak.endDate ? ' until ' + formatDateRangeWithYear(latestBreak.endDate, latestBreak.endDate) : ', ongoing')
    }] : [])
  ]
}
