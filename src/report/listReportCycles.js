// The latest cycles that began between the dates of a report, newest first, for its
// summary. Six, as other apps' reports for doctors have (Flo, Clue, Natural Cycles).
//   flowItems: the listed items of flow, see listOverviewItems
// Returns [{ startDate, lastDate: the last day that is known of it, lengthDays: null while
//   it goes on, remarks, bleedingDays: null if not known, bleedingGoesOn,
//   flowByDay: [the label of the heaviest flow of each period day, or null] }].

import CYCLE_ITEM_DEFINITIONS from '../policy/cycleItems.json' with { type: 'json' }
import { addCalendarDaysToDateString } from '../cycles/addCalendarDaysToDateString.js'
import { checkWhetherPeriodLengthIsKnown } from '../cycles/checkWhetherPeriodLengthIsKnown.js'
import { countCalendarDaysBetweenDateStrings } from '../cycles/countCalendarDaysBetweenDateStrings.js'
import { listFinishedCycles } from '../cycles/listFinishedCycles.js'
import { describeCycleRemarks } from './describeCycleRemarks.js'

const SHOWN_CYCLE_COUNT = 6
const FLOW_LABELS = CYCLE_ITEM_DEFINITIONS.flow.choices.map(([, choiceLabel]) => choiceLabel)

export function listReportCycles({ cycle, flowItems, startDate, endDate, todayDate }) {
  const periods = (cycle.periods || []).filter((onePeriod) => onePeriod.startDate <= endDate)
  const latestPeriod = periods.at(-1)
  const finishedCycles = listFinishedCycles(periods, cycle).filter((oneCycle) => !oneCycle.isBreak)
  const lastReportDate = endDate < todayDate ? endDate : todayDate
  const hasOngoingBreak = (cycle.recordedBreaks || []).some((oneBreak) => latestPeriod && (oneBreak.endDate === null || oneBreak.endDate > latestPeriod.startDate))
  const goingOn = latestPeriod && !hasOngoingBreak ? [{ startDate: latestPeriod.startDate, endDate: lastReportDate, lengthDays: null }] : []

  return finishedCycles.concat(goingOn).filter((oneCycle) => oneCycle.startDate >= startDate).slice(-SHOWN_CYCLE_COUNT).reverse()
    .map(function describeOneCycle(oneCycle) {
      const period = periods.find((onePeriod) => onePeriod.startDate === oneCycle.startDate)
      const markedDays = countCalendarDaysBetweenDateStrings(period.startDate, period.endDate) + 1
      const lengthIsKnown = checkWhetherPeriodLengthIsKnown(period, todayDate)
      const flowByDay = Array.from({ length: markedDays }, function findHeaviestFlow(unusedValue, dayIndex) {
        const calendarDate = addCalendarDaysToDateString(period.startDate, dayIndex)
        const levels = flowItems.filter((oneItem) => oneItem.firstDate <= calendarDate && calendarDate <= oneItem.lastDate && !oneItem.isAbsent)
          .map((oneItem) => FLOW_LABELS.indexOf(oneItem.choiceLabel))
        return levels.length === 0 ? null : FLOW_LABELS[Math.max(...levels)]
      })
      return {
        startDate: oneCycle.startDate, lastDate: oneCycle.endDate, lengthDays: oneCycle.lengthDays, remarks: describeCycleRemarks(oneCycle),
        bleedingDays: lengthIsKnown || period.endIsSetByUser ? markedDays : null, bleedingGoesOn: Boolean(period.endIsSetByUser) && !lengthIsKnown, flowByDay
      }
    })
}
