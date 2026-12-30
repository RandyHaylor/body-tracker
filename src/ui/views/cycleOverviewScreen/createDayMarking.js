// The period days and spotting days while the person marks them. Nothing is stored or
// calculated before Save. A day is never both: a tap that would change a day of the other
// kind says so, and is only done after the person agreed.
//   isSpotting: whether spotting days are being marked, else period days
// Returns { readMarkedDays(): see renderCycleMonth, checkWhetherIsChanged(), readDays():
//   { periods, spottingDates }, tapDay(calendarDate): null, or a function that converts,
//   checkWhetherIsMarked(calendarDate) }.

import { togglePeriodDay } from '../../../cycles/togglePeriodDay.js'
import { unmarkPeriodDay } from '../../../cycles/unmarkPeriodDay.js'

const isInPeriods = (periods, calendarDate) => periods.some(({ startDate, endDate }) => startDate <= calendarDate && calendarDate <= endDate)
const describeDays = ({ periods, spottingDates }) => JSON.stringify([periods.map(({ startDate, endDate }) => [startDate, endDate]), [...spottingDates].sort()])

export function createDayMarking({ periods, spottingDates, isSpotting, listDatesOfPeriods }) {
  const daysAtStart = { periods, spottingDates }
  let days = daysAtStart
  const checkWhetherIsMarked = (calendarDate) => (isSpotting ? days.spottingDates.includes(calendarDate) : isInPeriods(days.periods, calendarDate))

  function tapDay(calendarDate) {
    if (isSpotting) {
      if (isInPeriods(days.periods, calendarDate)) {
        return function convertToSpotting() {
          days = { periods: unmarkPeriodDay(days.periods, calendarDate), spottingDates: days.spottingDates.concat([calendarDate]) }
        }
      }
      days = {
        ...days, spottingDates: checkWhetherIsMarked(calendarDate) ? days.spottingDates.filter((oneDate) => oneDate !== calendarDate) : days.spottingDates.concat([calendarDate])
      }
      return null
    }
    const changedPeriods = togglePeriodDay(days.periods, calendarDate)
    const applyChange = () => {
      days = { periods: changedPeriods, spottingDates: days.spottingDates.filter((oneDate) => !isInPeriods(changedPeriods, oneDate)) }
    }
    if (days.spottingDates.some((oneDate) => isInPeriods(changedPeriods, oneDate))) return applyChange
    applyChange()
    return null
  }

  return {
    readMarkedDays() {
      const periodDates = new Set(listDatesOfPeriods(days.periods))
      const spottingSet = new Set(days.spottingDates)
      return { isSpotting, markedDates: isSpotting ? spottingSet : periodDates, referenceDates: isSpotting ? periodDates : spottingSet }
    },
    readDays: () => days,
    checkWhetherIsChanged: () => describeDays(days) !== describeDays(daysAtStart),
    checkWhetherIsMarked,
    tapDay
  }
}
