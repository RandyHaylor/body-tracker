// "My ☾ycle": the overview of one tracked cycle.
//   Cycle tab:    renderCycleDaysTab.js, by day and by past cycle.
//   Calendar tab: renderCycleCalendarTab.js.
//   Reports:      opens the app's Reports and graphs screen.
//
// Signature: renderCycleOverviewScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cyclePhases (see listCyclePhases), cycleStatus,
//                       cycleEntries, userEntries, todayDate, shownDate?,
//                       openedRoundStartDate?, deviceSpecificSettings? }
//   eventCallbacks:   { onAddSymptomsRequested(calendarDate),
//                       onReadingRequested(cycleEntry, calendarDate),
//                       onGeneralEntryRequested(userEntry, calendarDate),
//                       onCycleChangeRequested(changedCycleFields, shownDate,
//                                              openedRoundStartDate|null),
//                       onSettingsRequested(), onReportsRequested(),
//                       onBackRequested() }

import { readTemperatureUnit } from '../../../temperature/readTemperatureUnit.js'
import { buildMoonAsLetterCSvgMarkup } from '../../widgets/cycleWordmark/buildMoonAsLetterCSvgMarkup.js'
import { listOverviewItems } from './listOverviewItems.js'
import { renderCycleCalendarTab } from './renderCycleCalendarTab.js'
import { renderCycleDaysTab } from './renderCycleDaysTab.js'

export function renderCycleOverviewScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const { cycle, cycleEntries, userEntries, todayDate } = applicationState
  const listedItems = listOverviewItems(cycle, cycleEntries, userEntries, readTemperatureUnit(applicationState.deviceSpecificSettings), eventCallbacks)
  let shownDate = applicationState.shownDate || todayDate
  let shownTabName = 'Cycle'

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
      tabButton.addEventListener('click', () => (oneTabName === 'Reports' ? eventCallbacks.onReportsRequested() : showTab(oneTabName)))
    }
  }

  function showTab(tabName) {
    shownTabName = tabName
    rerenderScreen()
  }

  function rerenderScreen() {
    rootElement.replaceChildren()
    const titleElement = appendElement(rootElement, 'h2', 'bt-cycle-overview-title')
    titleElement.setAttribute('aria-label', 'My Cycle')
    titleElement.innerHTML = 'My ' + buildMoonAsLetterCSvgMarkup() + '<span>ycle</span>'
    const contentElement = appendElement(rootElement, 'div', 'bt-cycle-overview-content')
    if (shownTabName === 'Calendar') {
      renderCycleCalendarTab(contentElement, applicationState, {
        onDayRequested(calendarDate) {
          shownDate = calendarDate
          showTab('Cycle')
        }
      })
    } else {
      renderCycleDaysTab(contentElement, { ...applicationState, listedItems, shownDate }, {
        onDayShown(calendarDate) { shownDate = calendarDate },
        onAddSymptomsRequested: eventCallbacks.onAddSymptomsRequested,
        onCycleChangeRequested: eventCallbacks.onCycleChangeRequested
      })
    }
    const footerElement = appendElement(rootElement, 'div', 'bt-cycle-overview-footer')
    appendNavigationRow(footerElement)
  }
  rerenderScreen()

  return function cleanupCycleOverviewScreen() {
    rootElement.classList.remove('bt-cycle-overview-shell')
    rootElement.replaceChildren()
  }
}
