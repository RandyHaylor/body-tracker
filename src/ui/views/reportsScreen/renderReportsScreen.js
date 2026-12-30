// "Reports and graphs", for the whole app, with or without a cycle: the graphs, the
// cycle's own reports, and the doctor report. What opens from here goes back to
// here, and the graph stays as it was.
//
// Signature: renderReportsScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle|null, cyclePhases (see listCyclePhases), cycleEntries,
//                       userEntries, deviceSpecificSettings, todayDate, reportKeysLeftOut? }
//   eventCallbacks:   { onFileReady(file), checkWhetherIsAppPasscode(password),
//                       onReportChoicesUsed(reportKeysLeftOut),
//                       onBackRequested() }
// Returns a cleanup function.

import { readCycleWords } from '../../../cycles/readCycleWords.js'
import { showCycleColors } from '../../../cycles/showCycleColors.js'
import { listGraphSources } from '../../../graphs/listGraphSources.js'
import { listTemperatureReadings } from '../../../temperature/listTemperatureReadings.js'
import { readTemperatureUnit } from '../../../temperature/readTemperatureUnit.js'
import { listOverviewItems } from '../cycleOverviewScreen/listOverviewItems.js'
import { renderCycleLengthsReport } from './renderCycleLengthsReport.js'
import { renderDoctorReportForm } from './renderDoctorReportForm.js'
import { renderGraphExportForm } from './renderGraphExportForm.js'
import { renderGraphPanel } from './renderGraphPanel.js'
import { renderPhaseSymptomsReport } from './renderPhaseSymptomsReport.js'

const CYCLE_REPORTS = [
  { reportName: 'cycleLengths', title: 'Cycle lengths', description: 'Average, shortest and longest', renderReport: renderCycleLengthsReport },
  { reportName: 'phaseSymptoms', title: 'Symptoms by phase', description: 'What tends to happen when', renderReport: renderPhaseSymptomsReport }
]

export function renderReportsScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const { cycle, cycleEntries, userEntries, deviceSpecificSettings } = applicationState
  const temperatureUnit = readTemperatureUnit(deviceSpecificSettings)
  const cycleWords = readCycleWords(cycle)
  // What leaves the app has the normal words, unless the person wants their own there.
  const reportWords = readCycleWords(cycle, { isForReport: true })
  const graphSources = listGraphSources({ ...applicationState, temperatureUnit })
  const reportState = {
    ...applicationState, temperatureUnit, cycleWords, reportWords,
    listedItems: listOverviewItems(cycle, cycleEntries, userEntries, temperatureUnit, {}),
    exportedItems: listOverviewItems(cycle, cycleEntries, userEntries, temperatureUnit, {}, undefined, reportWords),
    temperatureReadings: listTemperatureReadings(userEntries, temperatureUnit),
    temperatureSources: graphSources
      .map((oneSource) => ({ ...oneSource, series: oneSource.series.filter((oneSeries) => oneSeries.kind === 'temperature'), eventRanges: [], phases: [] }))
      .filter((oneSource) => oneSource.series.length > 0)
  }
  let { reportKeysLeftOut } = applicationState
  let leaveOpenedReport = null

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  rootElement.replaceChildren()
  rootElement.classList.add('bt-reports-shell')
  showCycleColors(rootElement, cycle)
  const mainElement = appendElement(rootElement, 'div', 'bt-reports-content bt-scrolling-content')
  const actionBar = appendElement(rootElement, 'div', 'bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-themed-back-button', 'Back').addEventListener('click', function goBack() {
    if (leaveOpenedReport) leaveOpenedReport()
    else eventCallbacks.onBackRequested()
  })

  // renderReport(parentElement, state, eventCallbacks) may return a cleanup function.
  // state.actionBar: where Back is, for a button of its own.
  function openReport(renderReport, openedState, reportCallbacks = eventCallbacks) {
    mainElement.hidden = true
    const openedElement = appendElement(rootElement, 'div', 'bt-reports-content bt-scrolling-content')
    rootElement.insertBefore(openedElement, actionBar)
    const cleanupReport = renderReport(openedElement, { ...openedState, actionBar }, reportCallbacks)
    leaveOpenedReport = function closeOpenedReport() {
      if (cleanupReport) cleanupReport()
      openedElement.remove()
      mainElement.hidden = false
      leaveOpenedReport = null
    }
  }

  appendElement(mainElement, 'h2', 'bt-reports-title', 'Reports and graphs')
  appendElement(mainElement, 'h3', 'bt-reports-heading', 'Graphs')
  const cleanupGraphPanel = renderGraphPanel(mainElement, graphSources, {
    onExportRequested(graphState) {
      const exportedSources = listGraphSources({ ...applicationState, temperatureUnit, cycleWords: reportWords })
      openReport(renderGraphExportForm, { ...graphState, sources: graphState.sources.map(({ sourceId }) => exportedSources.find((oneSource) => oneSource.sourceId === sourceId)) })
    }
  }, applicationState.deviceSpecificSettings)

  if (cycle) {
    appendElement(mainElement, 'h3', 'bt-reports-heading', 'Your cycle')
    const reportList = appendElement(mainElement, 'div', 'bt-reports-list')
    for (const { reportName, title, description, renderReport } of CYCLE_REPORTS) {
      const reportButton = appendElement(reportList, 'button', 'bt-reports-list-button')
      reportButton.setAttribute('data-report', reportName)
      const textElement = appendElement(reportButton, 'span', 'bt-reports-list-text')
      appendElement(textElement, 'span', '', title)
      appendElement(textElement, 'span', 'bt-reports-list-description', description)
      appendElement(reportButton, 'span', 'bt-reports-list-arrow', '›')
      reportButton.addEventListener('click', () => openReport(renderReport, reportState))
    }
  }

  appendElement(mainElement, 'h3', 'bt-reports-heading', 'Doctor report')
  appendElement(mainElement, 'button', 'bt-cycle-overview-add-button', 'Make a doctor report')
    .addEventListener('click', () => openReport(renderDoctorReportForm, { ...reportState, reportKeysLeftOut }, {
      ...eventCallbacks,
      onReportChoicesUsed(changedKeys) {
        reportKeysLeftOut = changedKeys
        eventCallbacks.onReportChoicesUsed(changedKeys)
      }
    }))

  return function cleanupReportsScreen() {
    if (leaveOpenedReport) leaveOpenedReport()
    cleanupGraphPanel()
    showCycleColors(rootElement, null)
    rootElement.classList.remove('bt-reports-shell')
    rootElement.replaceChildren()
  }
}
