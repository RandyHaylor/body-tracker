// The summary of a report, on its first page or two (user, 2026-12-30): the latest cycles
// in a table, what was logged on which day of the cycle, and the averages by phase. For
// somebody without a cycle, how often each thing was logged.
//   included: function that says whether a key is in the report (see buildDoctorReport)
//   includedItems: the listed items that are in the report, between its dates
// Returns sections, see layOutReportPages.

import { addCalendarDaysToDateString } from '../cycles/addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from '../cycles/countCalendarDaysBetweenDateStrings.js'
import { calculateAverageNumber } from './calculateAverageNumber.js'
import { formatDateRangeWithYear } from './formatDateRangeWithYear.js'
import { groupItemsBySymptom } from './groupItemsBySymptom.js'
import { layOutCycleTable } from './layOutCycleTable.js'
import { layOutSymptomDayGrid } from './layOutSymptomDayGrid.js'
import { listReportCycles } from './listReportCycles.js'
import { listSymptomsByCycleDay } from './listSymptomsByCycleDay.js'

// So that a drawing always fits on a page.
const MOST_GRID_ROWS = 40

function buildAveragesSection({ cycleCount, hasEstimatedPhases, rows }, cycleWords) {
  return {
    heading: 'Averages by phase',
    rows: cycleCount === 0 ? [{ left: 'None', right: 'No finished cycle lies completely between these dates.' }] : [
      { left: 'From ' + cycleCount + (cycleCount === 1 ? ' finished cycle' : ' finished cycles'), right: hasEstimatedPhases ? 'Phases other than ' + cycleWords.menstrual.toLowerCase() + ' are estimated.' : 'Days that were marked.' },
      ...rows.map(({ nameText, averageText }) => ({ left: nameText, right: averageText }))
    ]
  }
}

function countEntries(includedItems) {
  return groupItemsBySymptom(includedItems).map(function describeEntries(sameKindItems) {
    const averageValue = calculateAverageNumber(sameKindItems)
    const latestDate = sameKindItems.map((oneItem) => oneItem.firstDate).sort().at(-1)
    return {
      left: sameKindItems[0].symptomName,
      right: 'logged ' + sameKindItems.length + (sameKindItems.length === 1 ? ' time' : ' times') + ', last on ' + formatDateRangeWithYear(latestDate, latestDate)
        + (averageValue === null ? '' : ', average ' + averageValue)
    }
  })
}

export function buildReportSummary({ cycle, includedItems, phaseAverages, cycleWords, included, startDate, endDate, todayDate }) {
  const sections = []
  const flowItems = included('cycle flow') ? includedItems.filter((oneItem) => oneItem.symptomKey === 'cycle flow') : []
  const reportCycles = cycle ? listReportCycles({ cycle, flowItems, startDate, endDate, todayDate }) : []
  if (reportCycles.length === 0) {
    if (includedItems.length > 0) sections.push({ heading: 'What was logged', rows: countEntries(includedItems) })
  } else {
    const latestText = reportCycles.length === 1 ? 'the latest cycle' : 'the latest ' + reportCycles.length + ' cycles'
    if (included('periods') || included('cycleLengths')) {
      const hasFlow = included('periods') && flowItems.length > 0
      sections.push({
        heading: 'Cycles: ' + latestText,
        graphLayout: layOutCycleTable(reportCycles, { hasLengths: included('cycleLengths'), hasPeriods: included('periods'), hasFlow }, cycleWords),
        legendItems: [], rows: [],
        noteText: hasFlow ? 'L: light, M: medium, H: heavy, the heaviest that was logged on that day. A gray box: a day of the ' + cycleWords.period.toLowerCase() + ' without it.' : undefined
      })
    }
    const dayCount = Math.max(...reportCycles.map((oneCycle) => countCalendarDaysBetweenDateStrings(oneCycle.startDate, oneCycle.lastDate) + 1))
    const gridItems = includedItems.filter((oneItem) => oneItem.symptomKey !== 'cycle flow')
    const symptomRows = listSymptomsByCycleDay(reportCycles, gridItems, dayCount)
    // Notes, temperatures, and what was only logged before these cycles.
    const otherNames = groupItemsBySymptom(gridItems).map(([firstItem]) => firstItem.symptomName).filter((oneName) => !symptomRows.some(({ name }) => name === oneName))
    if (symptomRows.length > 0) {
      const periodRow = {
        name: cycleWords.period, isPeriod: true, averageValue: null,
        cycleCountByDay: Array.from({ length: dayCount }, (unusedValue, dayIndex) => reportCycles.filter(({ flowByDay, startDate: firstDate, lastDate }) => (
          dayIndex < flowByDay.length && addCalendarDaysToDateString(firstDate, dayIndex) <= lastDate
        )).length)
      }
      const gridRows = [...(included('periods') ? [periodRow] : []), ...symptomRows]
      for (let firstRow = 0; firstRow < gridRows.length; firstRow += MOST_GRID_ROWS) {
        sections.push({
          heading: firstRow === 0 ? 'By day of the cycle: ' + latestText : 'By day of the cycle, continued',
          graphLayout: layOutSymptomDayGrid(gridRows.slice(firstRow, firstRow + MOST_GRID_ROWS), { cycleCount: reportCycles.length, dayCount }),
          legendItems: [], rows: [],
          noteText: firstRow + MOST_GRID_ROWS < gridRows.length ? undefined
            : 'A number says in how many of these cycles it was logged on that day. Average: of the numbers that were entered for it. Day 1 is the first day of the ' + cycleWords.period.toLowerCase() + '.'
              + (otherNames.length > 0 ? ' Not in this table: ' + otherNames.join(', ') + '.' : '')
        })
      }
    }
  }
  if (phaseAverages) sections.push(buildAveragesSection(phaseAverages, cycleWords))
  return sections
}
