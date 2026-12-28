// "My ☾ycle": the overview of one tracked cycle.
//   Cycle tab:    renderCycleDaysTab.js, by day and by past cycle.
//   Calendar tab: renderCycleCalendarTab.js.
//   Reports:      opens the app's Reports and graphs screen.
//
// Signature: renderCycleOverviewScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cyclePhases (see listCyclePhases), cycleStatus,
//                       cycleEntries, userEntries, userTopics?, todayDate,
//                       shownTabName? ('Cycle' unless 'Calendar'), shownDate?,
//                       shownPhaseType?, scrollPosition?,
//                       openedRoundStartDate?, deviceSpecificSettings? }
//   The user chooses which topics are included. The cycle keeps the ones taken
//   out (hiddenOverviewTopicNames), so a new topic shows by itself.
//   eventCallbacks:   { onAddSymptomsRequested(calendarDate),
//                       onReadingRequested(cycleEntry, calendarDate),
//                       onGeneralEntryRequested(userEntry, calendarDate),
//                       onPeriodEntered(the same: the user gave a period's dates),
//                       onCycleChangeRequested(changedCycleFields, shownDate,
//                                              openedRoundStartDate|null, shownTabName?),
//                       onNotHavingPeriodsRequested({ startOnDate|null, endBeforeDate|null },
//                                                   shownDate, shownTabName),
//                       onHiddenTopicsChangeRequested(hiddenTopicNames,
//                         { shownDate, shownPhaseType, scrollPosition }),
//                       onSettingsRequested(), onReportsRequested(),
//                       onBackRequested() }

import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { setPeriodDatesByUser } from '../../../cycles/setPeriodDatesByUser.js'
import { listTopicNamesWithEntries } from '../../../topics/listTopicNamesWithEntries.js'
import { listTemperatureReadings } from '../../../temperature/listTemperatureReadings.js'
import { readTemperatureUnit } from '../../../temperature/readTemperatureUnit.js'
import { buildMoonAsLetterCSvgMarkup } from '../../widgets/cycleWordmark/buildMoonAsLetterCSvgMarkup.js'
import { openEstimatedPeriodPopOver } from '../../widgets/estimatedPeriodPopOver/openEstimatedPeriodPopOver.js'
import { renderTopicSelection } from '../../widgets/topicSelection/renderTopicSelection.js'
import { listOverviewItems } from './listOverviewItems.js'
import { renderCycleCalendarTab } from './renderCycleCalendarTab.js'
import { renderCycleDaysTab } from './renderCycleDaysTab.js'

export function renderCycleOverviewScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const { cycle, cycleEntries, userEntries, userTopics = [], todayDate } = applicationState
  const temperatureUnit = readTemperatureUnit(applicationState.deviceSpecificSettings)
  const topicNames = listTopicNamesWithEntries(userTopics, userEntries)
  const hiddenTopicNames = cycle.hiddenOverviewTopicNames || []
  const checkWhetherIsHidden = (userEntry) => hiddenTopicNames.includes(userEntry.topicName)
  const shownEntries = userEntries.filter((oneEntry) => !checkWhetherIsHidden(oneEntry))
  const daysTabState = {
    ...applicationState, topicNames, hiddenTopicNames, temperatureUnit,
    listedItems: listOverviewItems(cycle, cycleEntries, shownEntries, temperatureUnit, eventCallbacks),
    hiddenItems: listOverviewItems(null, [], userEntries.filter(checkWhetherIsHidden), temperatureUnit, eventCallbacks),
    temperatureReadings: listTemperatureReadings(shownEntries, temperatureUnit)
  }
  let shownDate = applicationState.shownDate || todayDate
  // null: the phase of the shown day.
  let pickedPhaseType = applicationState.shownPhaseType || null
  let shownTabName = applicationState.shownTabName || 'Cycle'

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

  function openTopicSelection(shownPhaseType, contentElement) {
    const scrollPosition = contentElement.scrollTop
    renderTopicSelection(rootElement, { topicNames, hiddenTopicNames }, {
      onDone(changedNames) {
        if (JSON.stringify(changedNames) === JSON.stringify([...hiddenTopicNames].sort())) return
        eventCallbacks.onHiddenTopicsChangeRequested(changedNames, { shownDate, shownPhaseType, scrollPosition })
      }
    })
  }

  const knownPeriods = (cycle.periods || []).filter((onePeriod) => !onePeriod.isPredicted)
  const findPeriodAfter = (calendarDate) => knownPeriods.find((onePeriod) => onePeriod.startDate > calendarDate)

  // From an estimate still to come it starts now.
  function requestNotHavingPeriods(estimatedStartDate, dateToShow, tabName) {
    const periodAfter = findPeriodAfter(estimatedStartDate)
    eventCallbacks.onNotHavingPeriodsRequested({
      startOnDate: estimatedStartDate > todayDate ? null : estimatedStartDate, endBeforeDate: periodAfter ? periodAfter.startDate : null
    }, dateToShow, tabName)
  }

  function openEstimatedPeriod(startDate) {
    const periodBefore = knownPeriods.filter((onePeriod) => onePeriod.startDate < startDate).pop()
    const periodAfter = findPeriodAfter(startDate)
    openEstimatedPeriodPopOver(rootElement, {
      startDate,
      minimumDate: addCalendarDaysToDateString(periodBefore ? periodBefore.endDate : startDate, 1),
      maximumDate: periodAfter ? addCalendarDaysToDateString(periodAfter.startDate, -1) : todayDate
    }, {
      onDateChosen(calendarDate) {
        eventCallbacks.onPeriodEntered(
          setPeriodDatesByUser(cycle, startDate, { startDate: calendarDate, endDate: null }, cycleEntries), shownDate, null, 'Calendar'
        )
      },
      onNotHavingPeriodsRequested: () => requestNotHavingPeriods(startDate, shownDate, 'Calendar')
    })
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
    const contentElement = appendElement(rootElement, 'div', 'bt-cycle-overview-content bt-scrolling-content')
    if (shownTabName === 'Calendar') {
      renderCycleCalendarTab(contentElement, applicationState, {
        onDayRequested(calendarDate) {
          shownDate = calendarDate
          pickedPhaseType = null
          showTab('Cycle')
        },
        onEstimateRequested: openEstimatedPeriod
      })
    } else {
      renderCycleDaysTab(contentElement, { ...daysTabState, shownDate, pickedPhaseType }, {
        onDayShown(calendarDate) {
          shownDate = calendarDate
          pickedPhaseType = null
        },
        onPhasePicked(phaseType) { pickedPhaseType = phaseType },
        onTopicSelectionRequested(shownPhaseType) { openTopicSelection(shownPhaseType, contentElement) },
        onAddSymptomsRequested: eventCallbacks.onAddSymptomsRequested,
        onCycleChangeRequested: eventCallbacks.onCycleChangeRequested,
        onPeriodEntered: eventCallbacks.onPeriodEntered,
        onNotHavingPeriodsRequested: (startDate) => requestNotHavingPeriods(startDate, shownDate, 'Cycle')
      })
    }
    const footerElement = appendElement(rootElement, 'div', 'bt-cycle-overview-footer bt-fixed-bottom-action-bar')
    appendNavigationRow(footerElement)
  }
  rerenderScreen()
  rootElement.querySelector('.bt-cycle-overview-content').scrollTop = applicationState.scrollPosition || 0

  return function cleanupCycleOverviewScreen() {
    rootElement.classList.remove('bt-cycle-overview-shell')
    rootElement.replaceChildren()
  }
}
