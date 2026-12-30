// The doctor report: what the user chose to include, between two dates. First the basic
// facts, then a summary, then every entry on pages of its own (user, 2026-12-30).
// Returns { title, introLines, sections (see layOutReportPages),
// tableRows: [[date, kind, name, value]] }. sections are for the PDF, tableRows
// for the archive's table, which always has every entry.
//   cycle:             null for someone who does not track one
//   listedItems:       see listOverviewItems
//   phaseAverages:     see listPhaseAverages; none if they are not included
//   cycleWords:        see readCycleWords
//   includedKeys:      Set of 'periods', 'cycleLengths', 'breaks', 'detailedEntries' and
//                      the symptomKeys to include
//   graphSections:     more sections for the end of the summary

import { checkWhetherPeriodLengthIsKnown } from '../cycles/checkWhetherPeriodLengthIsKnown.js'
import { countCalendarDaysBetweenDateStrings } from '../cycles/countCalendarDaysBetweenDateStrings.js'
import { listFinishedCycles } from '../cycles/listFinishedCycles.js'
import { formatDateAndTime } from '../ui/formatting/formatDateAndTime.js'
import { buildReportSummary } from './buildReportSummary.js'
import { describeCycleRemarks } from './describeCycleRemarks.js'
import { formatDateRangeWithYear } from './formatDateRangeWithYear.js'
import { formatDayCount } from './formatDayCount.js'
import { listBasicFacts } from './listBasicFacts.js'

const formatDateWithYear = (calendarDate) => formatDateRangeWithYear(calendarDate, calendarDate)

function describeItem(listedItem) {
  if (listedItem.sourceType === 'topic' && listedItem.endedAt) {
    const startText = formatDateAndTime(listedItem.startedAt)
    return listedItem.reportText + (listedItem.isOpen ? ', since ' + startText + ', no end yet' : ', from ' + startText + ' to ' + formatDateAndTime(listedItem.endedAt) + (listedItem.endIsAutomatic ? ' (ended automatically)' : ''))
  }
  if (listedItem.isWholeDay || listedItem.firstDate !== listedItem.lastDate) return listedItem.reportText
  const clockTime = new Date(listedItem.startedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  return listedItem.reportText + ', at ' + clockTime
}

const describeCycle = (finishedCycle) => [formatDayCount(finishedCycle.lengthDays), ...describeCycleRemarks(finishedCycle)].join(', ')

export function buildDoctorReport({ cycle, cyclePhases, listedItems, phaseAverages, cycleWords, includedKeys, startDate, endDate, todayDate, graphSections = [] }) {
  const checkWhetherInRange = (firstDate, lastDate) => lastDate >= startDate && firstDate <= endDate
  const included = (oneKey) => includedKeys.has(oneKey)
  const detailedSections = []
  const tableRows = []

  if (cycle) {
    const periodsInRange = (cycle.periods || []).filter((onePeriod) => checkWhetherInRange(onePeriod.startDate, onePeriod.endDate))
    const cyclesInRange = listFinishedCycles(cycle.periods || [], cycle).filter((oneCycle) => !oneCycle.isBreak && checkWhetherInRange(oneCycle.startDate, oneCycle.endDate))
    const breaksInRange = (cycle.recordedBreaks || []).filter((oneBreak) => checkWhetherInRange(oneBreak.startDate, oneBreak.endDate || todayDate))
    if (includedKeys.has('periods') && periodsInRange.length > 0) {
      detailedSections.push({
        heading: cycleWords.period + ' days',
        rows: periodsInRange.map((onePeriod) => ({
          left: formatDateRangeWithYear(onePeriod.startDate, onePeriod.endDate),
          right: checkWhetherPeriodLengthIsKnown(onePeriod, todayDate)
            ? formatDayCount(countCalendarDaysBetweenDateStrings(onePeriod.startDate, onePeriod.endDate) + 1)
            : 'first day, length not known'
        }))
      })
    }
    if (includedKeys.has('cycleLengths') && cyclesInRange.length > 0) {
      detailedSections.push({
        heading: 'Cycles',
        rows: cyclesInRange.map((oneCycle) => ({ left: formatDateRangeWithYear(oneCycle.startDate, oneCycle.endDate), right: describeCycle(oneCycle) }))
      })
    }
    if (includedKeys.has('breaks') && breaksInRange.length > 0) {
      detailedSections.push({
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
    const { hasEstimatedPhases, rows } = phaseAverages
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
    detailedSections.push({
      heading: sameKindItems[0].symptomName,
      rows: sameKindItems.map((oneItem) => ({ left: formatDateRangeWithYear(oneItem.firstDate, oneItem.lastDate), right: describeItem(oneItem) }))
    })
  }

  const basicFacts = listBasicFacts({ cycle, cyclePhases, listedItems, cycleWords, included, startDate, endDate, todayDate })
  const summarySections = buildReportSummary({ cycle, includedItems, phaseAverages, cycleWords, included, startDate, endDate, todayDate }).concat(graphSections)
  const buildPart = (partHeading, partSections, changes = {}) => (partSections.length === 0 ? [] : [{ partHeading, ...changes }, ...partSections])
  return {
    title: 'Health report',
    introLines: [
      formatDateWithYear(startDate) + ' to ' + formatDateWithYear(endDate),
      'From the person’s own records. Days with nothing listed only mean nothing was recorded.'
    ],
    sections: [
      ...buildPart('Basic facts', basicFacts.length === 0 ? [] : [{ rows: basicFacts }]),
      ...buildPart('Summary', summarySections),
      ...buildPart('Detailed entries', included('detailedEntries') ? detailedSections : [], { startsNewPage: true })
    ],
    tableRows
  }
}
