// The doctor report: what the user chose to include, between two dates.
// Returns { title, introLines, sections: [{ heading, rows: [{ left, right }] }],
// tableRows: [[date, kind, name, value]] }. sections are for the PDF, tableRows
// for the archive's table.
//   cycle:             null for someone who does not track one
//   listedItems:       see listOverviewItems
//   phaseAverages:     see listPhaseAverages; none if they are not included
//   cycleWords:        see readCycleWords
//   includedKeys:      Set of 'periods', 'cycleLengths', 'breaks' and the
//                      symptomKeys to include

import { checkWhetherPeriodLengthIsKnown } from '../cycles/checkWhetherPeriodLengthIsKnown.js'
import { countCalendarDaysBetweenDateStrings } from '../cycles/countCalendarDaysBetweenDateStrings.js'
import { listFinishedCycles } from '../cycles/listFinishedCycles.js'
import { summarizeCycleLengths } from '../cycles/summarizeCycleLengths.js'
import { formatCalendarDateRange } from '../ui/formatting/formatCalendarDateRange.js'
import { formatDateAndTime } from '../ui/formatting/formatDateAndTime.js'

const formatRangeWithYear = (firstDate, lastDate) => formatCalendarDateRange(firstDate, lastDate) + ', ' + lastDate.slice(0, 4)
const formatDateWithYear = (calendarDate) => formatRangeWithYear(calendarDate, calendarDate)
const formatDayCount = (dayCount) => dayCount + (dayCount === 1 ? ' day' : ' days')

function describeItem(listedItem) {
  if (listedItem.sourceType === 'topic' && listedItem.endedAt) {
    const startText = formatDateAndTime(listedItem.startedAt)
    return listedItem.reportText + (listedItem.isOpen ? ', since ' + startText + ', no end yet' : ', from ' + startText + ' to ' + formatDateAndTime(listedItem.endedAt) + (listedItem.endIsAutomatic ? ' (ended automatically)' : ''))
  }
  if (listedItem.isWholeDay || listedItem.firstDate !== listedItem.lastDate) return listedItem.reportText
  const clockTime = new Date(listedItem.startedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  return listedItem.reportText + ', at ' + clockTime
}

function describeCycle(finishedCycle) {
  const remarks = []
  if (finishedCycle.isInterrupted) remarks.push('not counted as one cycle')
  else if (finishedCycle.touchesCloseStart) remarks.push('not part of the averages')
  if (finishedCycle.isLeftOut) remarks.push('marked as unusual')
  return formatDayCount(finishedCycle.lengthDays) + remarks.map((oneRemark) => ', ' + oneRemark).join('')
}

function describeLengths(cycle, cyclePhases, todayDate, cycleWords) {
  const { cycleLength, periodLength } = summarizeCycleLengths(cycle, cyclePhases, todayDate)
  const describeOne = ({ averageDays, shortestDays, longestDays, count }) => (shortestDays === longestDays
    ? formatDayCount(shortestDays) + (count === 1 ? '' : ' each time')
    : 'average ' + averageDays + ' days, from ' + shortestDays + ' to ' + longestDays + ' days') + ' (' + count + ' counted)'
  return [
    ...(cycleLength ? [{ left: 'Cycle length', right: describeOne(cycleLength) }] : []),
    ...(periodLength ? [{ left: cycleWords.period + ' length', right: describeOne(periodLength) }] : [])
  ]
}

export function buildDoctorReport({ cycle, cyclePhases, listedItems, phaseAverages, cycleWords, includedKeys, startDate, endDate, todayDate }) {
  const checkWhetherInRange = (firstDate, lastDate) => lastDate >= startDate && firstDate <= endDate
  const sections = []
  const tableRows = []

  if (cycle) {
    const periodsInRange = (cycle.periods || []).filter((onePeriod) => checkWhetherInRange(onePeriod.startDate, onePeriod.endDate))
    const cyclesInRange = listFinishedCycles(cycle.periods || [], cycle).filter((oneCycle) => !oneCycle.isBreak && checkWhetherInRange(oneCycle.startDate, oneCycle.endDate))
    const breaksInRange = (cycle.recordedBreaks || []).filter((oneBreak) => checkWhetherInRange(oneBreak.startDate, oneBreak.endDate || todayDate))
    const lengthRows = describeLengths(cycle, cyclePhases, todayDate, cycleWords)
    if (includedKeys.has('cycleLengths') && lengthRows.length > 0) sections.push({ heading: 'Lengths, from everything known', rows: lengthRows })
    if (includedKeys.has('periods') && periodsInRange.length > 0) {
      sections.push({
        heading: cycleWords.period + ' days',
        rows: periodsInRange.map((onePeriod) => ({
          left: formatRangeWithYear(onePeriod.startDate, onePeriod.endDate),
          right: checkWhetherPeriodLengthIsKnown(onePeriod, todayDate)
            ? formatDayCount(countCalendarDaysBetweenDateStrings(onePeriod.startDate, onePeriod.endDate) + 1)
            : 'first day, length not known'
        }))
      })
    }
    if (includedKeys.has('cycleLengths') && cyclesInRange.length > 0) {
      sections.push({
        heading: 'Cycles',
        rows: cyclesInRange.map((oneCycle) => ({ left: formatRangeWithYear(oneCycle.startDate, oneCycle.endDate), right: describeCycle(oneCycle) }))
      })
    }
    if (includedKeys.has('breaks') && breaksInRange.length > 0) {
      sections.push({
        heading: cycleWords.notHavingPeriods,
        rows: breaksInRange.map((oneBreak) => ({
          left: 'From ' + formatDateWithYear(oneBreak.startDate), right: oneBreak.endDate ? 'until ' + formatDateWithYear(oneBreak.endDate) : 'ongoing'
        }))
      })
      for (const { startDate: breakStart, endDate: breakEnd } of breaksInRange) {
        tableRows.push([breakEnd ? breakStart + ' to ' + breakEnd : breakStart, cycleWords.notHavingPeriods, '', breakEnd ? '' : 'ongoing'])
      }
    }
    for (const onePeriod of includedKeys.has('periods') ? periodsInRange : []) {
      tableRows.push([onePeriod.startDate, cycleWords.period, 'First day', onePeriod.startDate])
      tableRows.push([onePeriod.endDate, cycleWords.period, 'Last day', onePeriod.endDate])
    }
  }

  if (phaseAverages) {
    const { cycleCount, hasEstimatedPhases, rows } = phaseAverages
    sections.push({
      heading: 'Averages by phase',
      rows: cycleCount === 0 ? [{ left: 'None', right: 'No finished cycle lies completely between these dates.' }] : [
        { left: 'From ' + cycleCount + (cycleCount === 1 ? ' finished cycle' : ' finished cycles'), right: hasEstimatedPhases ? 'Phases other than ' + cycleWords.menstrual.toLowerCase() + ' are estimated.' : 'Days that were marked.' },
        ...rows.map(({ nameText, averageText }) => ({ left: nameText, right: averageText }))
      ]
    })
    for (const { nameText, averageText } of rows) {
      tableRows.push([startDate + ' to ' + endDate, 'Average by phase' + (hasEstimatedPhases ? ' (phases are estimated)' : ''), nameText, averageText])
    }
  }

  const includedItems = listedItems.filter((oneItem) => includedKeys.has(oneItem.symptomKey) && checkWhetherInRange(oneItem.firstDate, oneItem.lastDate))
  const itemsByKey = new Map()
  for (const oneItem of includedItems) {
    itemsByKey.set(oneItem.symptomKey, (itemsByKey.get(oneItem.symptomKey) || []).concat([oneItem]))
    const isCycleSymptom = oneItem.symptomKey.startsWith('cycle ')
    tableRows.push([
      oneItem.firstDate === oneItem.lastDate ? oneItem.firstDate : oneItem.firstDate + ' to ' + oneItem.lastDate,
      isCycleSymptom ? 'Cycle symptom' : 'General symptom', oneItem.symptomName, oneItem.reportText + (oneItem.endIsAutomatic ? ' (ended automatically)' : '')
    ])
  }
  for (const sameKindItems of itemsByKey.values()) {
    sections.push({
      heading: sameKindItems[0].symptomName,
      rows: sameKindItems.map((oneItem) => ({ left: formatRangeWithYear(oneItem.firstDate, oneItem.lastDate), right: describeItem(oneItem) }))
    })
  }

  return {
    title: 'Health report',
    introLines: [
      formatDateWithYear(startDate) + ' to ' + formatDateWithYear(endDate),
      'From the person’s own records. Days with nothing listed only mean nothing was recorded.'
    ],
    sections,
    tableRows
  }
}
