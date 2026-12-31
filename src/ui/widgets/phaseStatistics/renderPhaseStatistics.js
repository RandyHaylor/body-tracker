// What tends to happen in one phase, counted across finished cycles: how often,
// and the averages (see summarizeSymptomsByPhase). Cycle symptoms and topics are
// apart: they only meet here, when looking back. The same for the cycle overview
// and for Reports. What happened in too few cycles to say how often shows only its
// averages. Always says how many entries an average comes from.
//
// Signature: renderPhaseStatistics(parentElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cyclePhases, listedItems (see listOverviewItems),
//                       temperatureReadings (see listTemperatureReadings), temperatureUnit,
//                       titleText? , shownPhaseType: a phase or 'all', cycleWords,
//                       hasFolderTabs? (All and the phases as tabs below, else the phases as buttons),
//                       showsTopics (whether to have a part for topics),
//                       emptyTopicsText? (instead of topics, when none are chosen) }
//   eventCallbacks:   { onPhaseShown(phaseType),
//                       appendSourceNumber(containerElement, explanationId),
//                       appendTopicsButton?(containerElement) }

import { averageReadingsByPhase } from '../../../cycles/averageReadingsByPhase.js'
import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { listCycleRoundsFromPhases } from '../../../cycles/listCycleRoundsFromPhases.js'
import { readMinimumCyclesWithSymptom } from '../../../cycles/readMinimumCyclesWithSymptom.js'
import { summarizeSymptomsByPhase } from '../../../cycles/summarizeSymptomsByPhase.js'
import { describeAverage } from '../../formatting/describeAverage.js'

const NOTHING_REPEATED_TEXT = 'Nothing has repeated in this phase yet.'
const NOTHING_LOGGED_TEXT = 'Nothing was logged in this phase in a finished cycle.'

// The name is left out if it only repeats the symptom's.
function listAverageTexts({ symptomName, averages }) {
  return averages.map((oneAverage) => (oneAverage.name === symptomName ? '' : oneAverage.name + ' ') + describeAverage(oneAverage))
}

function describeHowOften({ timesLogged, usualChoice, ...oneSymptom }) {
  return [
    timesLogged + (timesLogged === 1 ? ' time' : ' times'),
    ...listAverageTexts(oneSymptom),
    ...(usualChoice === null ? [] : [(timesLogged === 1 ? '' : 'usually ') + usualChoice])
  ].join(' · ')
}

function describeDays({ firstDayOfPhase, lastDayOfPhase }, phaseType) {
  return (firstDayOfPhase === lastDayOfPhase ? 'day ' + firstDayOfPhase : 'days ' + firstDayOfPhase + '–' + lastDayOfPhase)
    + (phaseType === 'all' ? ' of the cycle' : ' of this phase')
}

export function renderPhaseStatistics(parentElement, applicationState, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const { cycle, cyclePhases, listedItems, temperatureReadings, temperatureUnit, titleText, showsTopics, emptyTopicsText, cycleWords, hasFolderTabs = false } = applicationState
  const cycleRounds = listCycleRoundsFromPhases(cyclePhases, cycle.periods)
  const minimumCycles = readMinimumCyclesWithSymptom(cycle)
  const phaseSummary = summarizeSymptomsByPhase(cyclePhases, cycleRounds, listedItems, minimumCycles)
  const averageTemperatures = averageReadingsByPhase(cyclePhases, cycleRounds, temperatureReadings.map(({ timestamp, temperature }) => ({
    calendarDate: convertIsoTimestampToLocalCalendarDateString(timestamp), value: temperature
  })))
  let { shownPhaseType } = applicationState

  const readPhaseName = (phaseType) => (phaseType === 'all' ? 'All' : cycleWords[phaseType])
  const statisticsCard = appendElement(parentElement, 'div', 'bt-cycle-overview-card bt-phase-statistics' + (hasFolderTabs ? ' bt-phase-statistics--above-tabs bt-scrolling-content' : ''))
  const tabsElement = hasFolderTabs ? appendElement(parentElement, 'div', 'bt-phase-statistics-tabs') : null

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  function appendRow(groupElement, nameText, countText, ...detailTexts) {
    const rowElement = appendElement(groupElement, 'div', 'bt-cycle-reports-row')
    appendElement(rowElement, 'span', 'bt-cycle-overview-item-title', nameText)
    appendElement(rowElement, 'span', 'bt-cycle-reports-count', countText)
    for (const oneText of detailTexts) appendElement(rowElement, 'span', 'bt-cycle-reports-days', oneText)
  }

  function appendGroup(sourceType, headingText) {
    const groupElement = appendElement(statisticsCard, 'section', 'bt-phase-statistics-group')
    groupElement.setAttribute('data-statistics-group', sourceType)
    const headingRow = appendElement(groupElement, 'div', 'bt-phase-statistics-heading-row')
    appendElement(headingRow, 'h4', 'bt-phase-statistics-heading', headingText)
    if (sourceType === 'topic' && eventCallbacks.appendTopicsButton) eventCallbacks.appendTopicsButton(headingRow)

    const { symptoms, symptomsWithOnlyAverage } = [phaseSummary.wholeCycles, ...phaseSummary.phases].find((onePhase) => onePhase.type === shownPhaseType)
    const isFromSource = (oneSymptom) => oneSymptom.sourceType === sourceType
    const shownSymptoms = symptoms.filter(isFromSource)
    const shownAverages = symptomsWithOnlyAverage.filter(isFromSource)
    for (const oneSymptom of shownSymptoms) {
      appendRow(groupElement, oneSymptom.symptomName, 'in ' + oneSymptom.cyclesWithSymptom + ' of ' + oneSymptom.cycleCount + (oneSymptom.cycleCount === 1 ? ' cycle' : ' cycles'),
        describeHowOften(oneSymptom), describeDays(oneSymptom, shownPhaseType))
    }
    for (const oneSymptom of shownAverages) appendRow(groupElement, oneSymptom.symptomName, '', listAverageTexts(oneSymptom).join(' · '))
    const averageTemperature = sourceType === 'topic' ? averageTemperatures[shownPhaseType] : null
    if (averageTemperature) {
      const { averageValue, readingCount } = averageTemperature
      appendRow(groupElement, 'Temperature', 'from ' + readingCount + (readingCount === 1 ? ' reading' : ' readings'),
        'average ' + averageValue + '\u00a0°' + temperatureUnit)
    }
    if (shownSymptoms.length + shownAverages.length === 0 && !averageTemperature) {
      appendElement(groupElement, 'p', 'bt-cycle-overview-note', (sourceType === 'topic' && emptyTopicsText) || (minimumCycles === 1 ? NOTHING_LOGGED_TEXT : NOTHING_REPEATED_TEXT))
    }
  }

  function appendPhaseButton(containerElement, className, phaseType) {
    const phaseButton = appendElement(containerElement, 'button', className + ' bt-cycle-overview-phase--' + phaseType, readPhaseName(phaseType))
    phaseButton.addEventListener('click', function showPhase() {
      shownPhaseType = phaseType
      eventCallbacks.onPhaseShown(phaseType)
      rerenderStatistics()
      statisticsCard.scrollTop = 0
    })
    return phaseButton
  }

  function rerenderTabs() {
    if (!tabsElement) return
    tabsElement.replaceChildren()
    tabsElement.setAttribute('role', 'tablist')
    for (const phaseType of ['all', ...phaseSummary.phases.map((onePhase) => onePhase.type)]) {
      const tabButton = appendPhaseButton(tabsElement, 'bt-phase-statistics-tab', phaseType)
      tabButton.setAttribute('role', 'tab')
      tabButton.setAttribute('aria-selected', String(phaseType === shownPhaseType))
    }
  }

  function rerenderStatistics() {
    statisticsCard.replaceChildren()
    if (titleText) appendElement(statisticsCard, 'h3', 'bt-cycle-overview-day-title', titleText)
    rerenderTabs()
    const { countedCycleCount } = phaseSummary
    if (countedCycleCount === 0) {
      appendElement(statisticsCard, 'p', 'bt-cycle-overview-note', 'This needs a finished cycle. There is none yet.')
      return
    }

    if (!hasFolderTabs) {
      const phaseButtonRow = appendElement(statisticsCard, 'div', 'bt-cycle-reports-phase-row')
      for (const { type } of phaseSummary.phases) appendPhaseButton(phaseButtonRow, 'bt-cycle-reports-phase-button', type).setAttribute('aria-pressed', String(type === shownPhaseType))
    }
    appendGroup('cycle', 'Cycle symptoms')
    if (showsTopics) appendGroup('topic', 'Topics')

    const countNote = appendElement(statisticsCard, 'p', 'bt-cycle-overview-note',
      'From ' + countedCycleCount + (countedCycleCount === 1 ? ' finished cycle' : ' finished cycles') + '. ' + (minimumCycles === 1
        ? '' : 'Averages show from the first cycle on, how often something happens from ' + minimumCycles + ' cycles on. ') + 'Phases are estimated from the days you marked.')
    eventCallbacks.appendSourceNumber(countNote, 'phases')
  }
  rerenderStatistics()
}
