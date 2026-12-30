// Make a doctor report: a password-protected file for someone else. The user picks
// the dates and, one by one, what goes in: parts of the cycle, topics, and the
// temperature graph. It starts with the choices of the last report (user,
// 2026-12-27); only what was switched off is known, so anything new is on.
// The first one has no estimates in it (user, 2026-12-29). Without the detailed entries it
// is only the basic facts and the summary.
//
// Signature: renderDoctorReportForm(parentElement, applicationState, eventCallbacks)
//   applicationState: { cycle|null, cyclePhases, listedItems, todayDate, cycleWords,
//                       exportedItems and reportWords: the same with the words for reports,
//                       temperatureSources (graph sources, see listGraphSources),
//                       temperatureReadings (see listTemperatureReadings), temperatureUnit,
//                       reportKeysLeftOut?, actionBar (for Create report) }
//   eventCallbacks:   { onFileReady({ fileName, mimeType, fileBytes }),
//                       onReportChoicesUsed(reportKeysLeftOut): a report was made,
//                       checkWhetherIsAppPasscode(password) }
// Returns a cleanup function.

import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import notHavingPeriods from '../../../policy/notHavingPeriods.json' with { type: 'json' }
import { assignSeriesColors } from '../../../graphs/assignSeriesColors.js'
import { layOutGraph } from '../../../graphs/layOutGraph.js'
import { buildDoctorReport } from '../../../report/buildDoctorReport.js'
import { createReportFile } from '../../../report/createReportFile.js'
import { listPhaseAverages } from '../../../report/listPhaseAverages.js'
import { formatCalendarDateRange } from '../../formatting/formatCalendarDateRange.js'
import { renderCalendarDayPicker } from '../../widgets/calendarDayPicker/renderCalendarDayPicker.js'
import { renderProtectedFileForm } from '../../widgets/protectedFileForm/renderProtectedFileForm.js'

const FILE_FORMATS = [
  { choiceName: 'pdf', label: 'PDF', helpText: 'Opens in a normal PDF reader, which asks for the password.' },
  { choiceName: 'archive', label: 'Archive', helpText: 'A table in an encrypted zip file, without graphs. On Windows it needs a program like 7-Zip.' }
]
const GRAPH_WIDTH = 400
// Only keeps the month arrows from going back forever.
const EARLIEST_DATE_DAYS_AGO = 3650
const CYCLE_GROUP_NAME = 'Your cycle'
const TOPICS_GROUP_NAME = 'Your topics'
const PARTS_GROUP_NAME = 'After the summary'
const DETAILED_ENTRIES_KEY = 'detailedEntries'
const KEYS_LEFT_OUT_AT_FIRST = ['phaseAverages']

export function renderDoctorReportForm(parentElement, applicationState, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const { cycle, cyclePhases, listedItems, exportedItems, cycleWords, reportWords, temperatureSources, temperatureReadings, temperatureUnit, todayDate, actionBar, reportKeysLeftOut = KEYS_LEFT_OUT_AT_FIRST } = applicationState
  const knownDates = listedItems.map((oneItem) => oneItem.firstDate).concat(((cycle && cycle.periods) || []).map((onePeriod) => onePeriod.startDate)).sort()
  const chosenDates = { Start: knownDates[0] || todayDate, End: todayDate }
  let openedDateName = null

  const choicesByKey = new Map()
  function addChoice(choiceKey, choiceName, groupName) {
    choicesByKey.set(choiceKey, { choiceName, groupName, entryCount: null })
  }
  if (cycle) {
    addChoice('periods', cycleWords.period + ' days', CYCLE_GROUP_NAME)
    addChoice('cycleLengths', 'Cycle lengths', CYCLE_GROUP_NAME)
    if ((cycle.recordedBreaks || []).length > 0) addChoice('breaks', cycleWords.notHavingPeriods, CYCLE_GROUP_NAME)
    addChoice('periodAverages', 'Averages, ' + cycleWords.menstrual.toLowerCase(), CYCLE_GROUP_NAME)
    addChoice('phaseAverages', 'Averages, ' + cycleWords.follicular.toLowerCase() + ' and ' + cycleWords.luteal.toLowerCase() + ' (estimated)', CYCLE_GROUP_NAME)
  }
  for (const oneItem of listedItems) {
    // "Not having periods" is a choice of its own, above.
    if (oneItem.symptomKey === 'cycle ' + notHavingPeriods.item) continue
    const formerChoice = choicesByKey.get(oneItem.symptomKey)
    choicesByKey.set(oneItem.symptomKey, {
      choiceName: oneItem.symptomName,
      groupName: oneItem.symptomKey.startsWith('cycle ') ? CYCLE_GROUP_NAME : TOPICS_GROUP_NAME,
      entryCount: (formerChoice ? formerChoice.entryCount : 0) + 1
    })
  }
  if (temperatureSources.length > 0) addChoice('temperatureGraph', 'Temperature graph', TOPICS_GROUP_NAME)
  addChoice(DETAILED_ENTRIES_KEY, 'Detailed entries, every one by date', PARTS_GROUP_NAME)
  const includedKeys = new Set([...choicesByKey.keys()].filter((oneKey) => !reportKeysLeftOut.includes(oneKey)))
  // A choice that is not offered now, such as a topic without entries, stays.
  const listKeysLeftOut = () => reportKeysLeftOut.filter((oneKey) => !choicesByKey.has(oneKey))
    .concat([...choicesByKey.keys()].filter((oneKey) => !includedKeys.has(oneKey))).sort()

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const formElement = appendElement(parentElement, 'div', 'bt-cycle-overview-days-tab')
  const datesCard = appendElement(formElement, 'div', 'bt-cycle-overview-card')
  const includeCard = appendElement(formElement, 'div', 'bt-cycle-overview-card')

  function rerenderDates() {
    datesCard.replaceChildren()
    appendElement(datesCard, 'h3', 'bt-cycle-overview-day-title', 'Doctor report')
    for (const oneDateName of ['Start', 'End']) {
      const dateRow = appendElement(datesCard, 'div', 'bt-cycle-settings-row')
      appendElement(dateRow, 'span', '', oneDateName)
      const shownDate = chosenDates[oneDateName]
      appendElement(dateRow, 'button', 'bt-cycle-symptom-entry-small-button', formatCalendarDateRange(shownDate, shownDate) + ', ' + shownDate.slice(0, 4) + ' ▾')
        .addEventListener('click', function toggleDatePicker() {
          openedDateName = openedDateName === oneDateName ? null : oneDateName
          rerenderDates()
        })
      if (openedDateName !== oneDateName) continue
      renderCalendarDayPicker(datesCard, {
        selectedDate: shownDate,
        minimumDate: oneDateName === 'Start' ? addCalendarDaysToDateString(todayDate, -EARLIEST_DATE_DAYS_AGO) : chosenDates.Start,
        maximumDate: oneDateName === 'Start' ? chosenDates.End : todayDate
      }, {
        onDaySelected(calendarDate) {
          chosenDates[oneDateName] = calendarDate
          openedDateName = null
          rerenderDates()
        }
      })
    }
  }

  // On white, as reports are printed.
  function buildTemperatureSection() {
    const [startTime, endTime] = [chosenDates.Start, addCalendarDaysToDateString(chosenDates.End, 1)]
      .map((calendarDate) => new Date(calendarDate + 'T00:00:00').getTime())
    return {
      heading: 'Temperature graph',
      graphLayout: layOutGraph({
        sources: temperatureSources, hiddenSeriesIds: new Set(), colorBySeriesId: assignSeriesColors(temperatureSources, {}),
        view: { startTime, endTime }, width: GRAPH_WIDTH, graphMode: 'line', graphTheme: 'light', lineCurvature: 'none'
      }),
      legendItems: [],
      rows: []
    }
  }

  for (const oneGroupName of [CYCLE_GROUP_NAME, TOPICS_GROUP_NAME, PARTS_GROUP_NAME]) {
    const choicesOfGroup = [...choicesByKey].filter(([, oneChoice]) => oneChoice.groupName === oneGroupName)
    if (choicesOfGroup.length === 0) continue
    appendElement(includeCard, 'h3', 'bt-cycle-overview-panel-label', 'Include · ' + oneGroupName)
    for (const [choiceKey, { choiceName, entryCount }] of choicesOfGroup) {
      const choiceRow = appendElement(includeCard, 'div', 'bt-cycle-settings-row')
      appendElement(choiceRow, 'span', '', choiceName + (entryCount === null ? '' : ' (' + entryCount + ')'))
      const choiceSwitch = appendElement(choiceRow, 'button', 'bt-cycle-settings-switch')
      choiceSwitch.setAttribute('role', 'switch')
      choiceSwitch.setAttribute('aria-label', choiceName)
      choiceSwitch.setAttribute('aria-checked', String(includedKeys.has(choiceKey)))
      choiceSwitch.addEventListener('click', function toggleIncluded() {
        if (includedKeys.has(choiceKey)) includedKeys.delete(choiceKey)
        else includedKeys.add(choiceKey)
        choiceSwitch.setAttribute('aria-checked', String(includedKeys.has(choiceKey)))
      })
    }
  }

  const cleanupFileForm = renderProtectedFileForm(formElement, {
    titleText: 'Password-protected file', choices: FILE_FORMATS, firstChoiceName: 'pdf', actionBar,
    buttonText: 'Create report', passwordPlaceholder: 'Password for this report',
    createdText: 'Report created. Give the password separately from the file, for example by phone, never in the same email.'
  }, {
    findProblem: () => ([...includedKeys].every((oneKey) => oneKey === DETAILED_ENTRIES_KEY) ? 'Choose something to include.' : null),
    createFile(fileFormat, password) {
      const reportOptions = { cycle, cyclePhases, listedItems: exportedItems, cycleWords: reportWords, includedKeys, startDate: chosenDates.Start, endDate: chosenDates.End, todayDate }
      const phaseTypes = [...(includedKeys.has('periodAverages') ? ['menstrual'] : []), ...(includedKeys.has('phaseAverages') ? ['follicular', 'luteal'] : [])]
      const report = buildDoctorReport({
        ...reportOptions,
        phaseAverages: phaseTypes.length > 0 ? listPhaseAverages({ ...reportOptions, phaseTypes, temperatureReadings, temperatureUnit }) : null,
        graphSections: includedKeys.has('temperatureGraph') ? [buildTemperatureSection()] : []
      })
      return createReportFile(report, fileFormat, password, 'report')
    },
    onFileReady(createdFile) {
      eventCallbacks.onFileReady(createdFile)
      eventCallbacks.onReportChoicesUsed(listKeysLeftOut())
    },
    checkWhetherIsAppPasscode: eventCallbacks.checkWhetherIsAppPasscode
  })
  rerenderDates()

  return function cleanupDoctorReportForm() {
    cleanupFileForm()
    formElement.remove()
  }
}
