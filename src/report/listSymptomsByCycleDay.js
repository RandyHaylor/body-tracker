// In how many of some cycles each symptom was logged on each day of the cycle, for the
// summary of a report: whether something comes at the same time in every cycle.
//   reportCycles: see listReportCycles
//   listedItems:  what is in the report, without flow. Logged as not there does not count
// Returns [{ name, cycleCountByDay: [number for day 1, day 2, ...], averageValue|null }],
// what was there on the most days first.

import { addCalendarDaysToDateString } from '../cycles/addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from '../cycles/countCalendarDaysBetweenDateStrings.js'
import { calculateAverageNumber } from './calculateAverageNumber.js'
import { groupItemsBySymptom } from './groupItemsBySymptom.js'

export function listSymptomsByCycleDay(reportCycles, listedItems, dayCount) {
  return groupItemsBySymptom(listedItems.filter((oneItem) => !oneItem.isAbsent)).map(function describeSymptom(sameKindItems) {
    const cycleCountByDay = Array(dayCount).fill(0)
    const countedItems = new Set()
    for (const { startDate, lastDate } of reportCycles) {
      const daysOfCycle = new Set()
      for (const oneItem of sameKindItems) {
        const firstDate = oneItem.firstDate > startDate ? oneItem.firstDate : startDate
        const finalDate = oneItem.lastDate < lastDate ? oneItem.lastDate : lastDate
        for (let calendarDate = firstDate; calendarDate <= finalDate; calendarDate = addCalendarDaysToDateString(calendarDate, 1)) {
          daysOfCycle.add(countCalendarDaysBetweenDateStrings(startDate, calendarDate))
          countedItems.add(oneItem)
        }
      }
      for (const dayIndex of daysOfCycle) cycleCountByDay[dayIndex] += 1
    }
    return { name: sameKindItems[0].symptomName, cycleCountByDay, averageValue: calculateAverageNumber([...countedItems]) }
  }).filter(({ cycleCountByDay }) => cycleCountByDay.some((cycleCount) => cycleCount > 0))
    .sort((oneSymptom, otherSymptom) => sumNumbers(otherSymptom.cycleCountByDay) - sumNumbers(oneSymptom.cycleCountByDay) || oneSymptom.name.localeCompare(otherSymptom.name))
}

function sumNumbers(numbers) {
  return numbers.reduce((numberSum, oneNumber) => numberSum + oneNumber, 0)
}
