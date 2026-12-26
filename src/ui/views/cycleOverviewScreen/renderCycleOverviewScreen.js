// "My ☾ycle": the overview of one tracked cycle.
//   Cycle tab:    renderCycleDaysTab.js, by day and by past cycle.
//   Calendar tab: renderCycleCalendarTab.js.
//   Reports tab:  its own tabs, just above the main ones: Stats
//                 (renderCycleStatsReport.js) and Phase symptoms
//                 (renderCycleReportsTab.js), Generate report
//                 (renderCycleHistoryReportForm.js).
//
// Signature: renderCycleOverviewScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cyclePhases (see listCyclePhases), cycleStatus,
//                       cycleEntries, userEntries, todayDate, shownDate?,
//                       openedRoundStartDate? }
//   eventCallbacks:   { onAddSymptomsRequested(calendarDate),
//                       onReadingRequested(cycleEntry, calendarDate),
//                       onGeneralEntryRequested(userEntry, calendarDate),
//                       onCycleChangeRequested(changedCycleFields, shownDate,
//                                              openedRoundStartDate|null),
//                       onSettingsRequested(), onBackRequested(),
//                       onReportFileReady(file), checkWhetherIsAppPasscode(password) }

import { listOverviewItems } from './listOverviewItems.js'
import { renderCycleCalendarTab } from './renderCycleCalendarTab.js'
import { renderCycleDaysTab } from './renderCycleDaysTab.js'
import { renderCycleHistoryReportForm } from './renderCycleHistoryReportForm.js'
import { renderCycleReportsTab } from './renderCycleReportsTab.js'
import { renderCycleStatsReport } from './renderCycleStatsReport.js'

const REPORT_NAMES = ['Stats', 'Phase symptoms', 'Generate report']
const MOON_AS_LETTER_C_SVG_MARKUP =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3.6A9 9 0 1 0 17 20.4 7.4 7.4 0 1 1 17 3.6Z" fill="currentColor"/></svg>'

export function renderCycleOverviewScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const { cycle, cycleEntries, userEntries, todayDate } = applicationState
  const listedItems = listOverviewItems(cycle, cycleEntries, userEntries, eventCallbacks)
  let shownDate = applicationState.shownDate || todayDate
  let shownTabName = 'Cycle'
  let shownReportName = 'Stats'
  let cleanupShownReport = null

  rootElement.classList.add('bt-cycle-overview-shell')

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  function appendNavigationRow(footerElement) {
    const navigationRow = appendElement(footerElement, 'div', 'bt-cycle-overview-navigation-row')
    const settingsButton = appendElement(navigationRow, 'button', 'bt-cycle-overview-round-button', '⚙')
    settingsButton.setAttribute('aria-label', 'Cycle settings')
    settingsButton.addEventListener('click', () => eventCallbacks.onSettingsRequested())
    const backButton = appendElement(navigationRow, 'button', 'bt-cycle-overview-round-button bt-cycle-overview-back-button', '←')
    backButton.setAttribute('aria-label', 'Back')
    backButton.addEventListener('click', () => eventCallbacks.onBackRequested())
    const tabRow = appendElement(navigationRow, 'div', 'bt-cycle-overview-tab-row')
    for (const oneTabName of ['Cycle', 'Calendar', 'Reports']) {
      const tabButton = appendElement(tabRow, 'button',
        'bt-cycle-overview-tab' + (oneTabName === shownTabName ? ' bt-cycle-overview-tab--selected' : ''), oneTabName)
      tabButton.setAttribute('aria-pressed', String(oneTabName === shownTabName))
      tabButton.addEventListener('click', () => showTab(oneTabName))
    }
  }

  function appendReportTabs(footerElement) {
    const reportTabRow = appendElement(footerElement, 'div', 'bt-cycle-overview-report-tab-row')
    for (const oneReportName of REPORT_NAMES) {
      const reportButton = appendElement(reportTabRow, 'button', 'bt-cycle-overview-report-tab', oneReportName)
      reportButton.setAttribute('aria-pressed', String(oneReportName === shownReportName))
      reportButton.addEventListener('click', function showReport() {
        shownReportName = oneReportName
        rerenderScreen()
      })
    }
  }

  function showTab(tabName) {
    shownTabName = tabName
    rerenderScreen()
  }

  function leaveShownReport() {
    if (cleanupShownReport) cleanupShownReport()
    cleanupShownReport = null
  }

  function rerenderScreen() {
    leaveShownReport()
    rootElement.replaceChildren()
    const titleElement = appendElement(rootElement, 'h2', 'bt-cycle-overview-title')
    titleElement.setAttribute('aria-label', 'My Cycle')
    titleElement.innerHTML = 'My ' + MOON_AS_LETTER_C_SVG_MARKUP + '<span>ycle</span>'
    const contentElement = appendElement(rootElement, 'div', 'bt-cycle-overview-content')
    if (shownTabName === 'Calendar') {
      renderCycleCalendarTab(contentElement, applicationState, {
        onDayRequested(calendarDate) {
          shownDate = calendarDate
          showTab('Cycle')
        }
      })
    } else if (shownTabName === 'Reports') {
      const renderShownReport = {
        Stats: renderCycleStatsReport, 'Phase symptoms': renderCycleReportsTab, 'Generate report': renderCycleHistoryReportForm
      }[shownReportName]
      cleanupShownReport = renderShownReport(contentElement, { ...applicationState, listedItems }, eventCallbacks) || null
    } else {
      renderCycleDaysTab(contentElement, { ...applicationState, listedItems, shownDate }, {
        onDayShown(calendarDate) { shownDate = calendarDate },
        onAddSymptomsRequested: eventCallbacks.onAddSymptomsRequested,
        onCycleChangeRequested: eventCallbacks.onCycleChangeRequested
      })
    }
    const footerElement = appendElement(rootElement, 'div', 'bt-cycle-overview-footer')
    if (shownTabName === 'Reports') appendReportTabs(footerElement)
    appendNavigationRow(footerElement)
  }
  rerenderScreen()

  return function cleanupCycleOverviewScreen() {
    leaveShownReport()
    rootElement.classList.remove('bt-cycle-overview-shell')
    rootElement.replaceChildren()
  }
}
