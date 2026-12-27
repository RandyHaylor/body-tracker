// What tends to happen in one phase, counted across finished cycles: how often,
// and the averages (see summarizeSymptomsByPhase). Cycle symptoms and topics are
// apart: they only meet here, when looking back. The same for the cycle overview
// and for Reports. Always shows the count, never only an average.
//
// Signature: renderPhaseStatistics(parentElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cyclePhases, listedItems (see listOverviewItems),
//                       temperatureReadings (see listTemperatureReadings), temperatureUnit,
//                       titleText, shownPhaseType, showsTopics (whether to have a part for topics),
//                       emptyTopicsText? (instead of topics, when none are chosen) }
//   eventCallbacks:   { onPhaseShown(phaseType),
//                       appendSourceNumber(containerElement, explanationId),
//                       appendTopicsButton?(containerElement) }

import { averageReadingsByPhase } from '../../../cycles/averageReadingsByPhase.js'
import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { listCycleRoundsFromPhases } from '../../../cycles/listCycleRoundsFromPhases.js'
import { readMinimumCyclesWithSymptom } from '../../../cycles/readMinimumCyclesWithSymptom.js'
import { summarizeSymptomsByPhase } from '../../../cycles/summarizeSymptomsByPhase.js'

const PHASE_DISPLAY_NAMES = { menstrual: 'Menstrual', follicular: 'Follicular', luteal: 'Luteal' }
const NOTHING_REPEATED_TEXT = 'Nothing has repeated in this phase yet.'

function describeHowOften({ symptomName, timesLogged, averages, usualChoice }) {
  return [
    timesLogged + (timesLogged === 1 ? ' time' : ' times'),
    ...averages.map(({ name, averageValue }) => (name === symptomName ? '' : name + ' ') + 'average ' + averageValue),
    ...(usualChoice === null ? [] : ['usually ' + usualChoice])
  ].join(' · ')
}

function describeDays({ firstDayOfPhase, lastDayOfPhase }) {
  return (firstDayOfPhase === lastDayOfPhase ? 'day ' + firstDayOfPhase : 'days ' + firstDayOfPhase + '–' + lastDayOfPhase)
    + ' of this phase'
}

export function renderPhaseStatistics(parentElement, applicationState, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const { cycle, cyclePhases, listedItems, temperatureReadings, temperatureUnit, titleText, showsTopics, emptyTopicsText } = applicationState
  const cycleRounds = listCycleRoundsFromPhases(cyclePhases, cycle.periods)
  const minimumCycles = readMinimumCyclesWithSymptom(cycle)
  const phaseSummary = summarizeSymptomsByPhase(cyclePhases, cycleRounds, listedItems, minimumCycles)
  const averageTemperatures = averageReadingsByPhase(cyclePhases, cycleRounds, temperatureReadings.map(({ timestamp, temperature }) => ({
    calendarDate: convertIsoTimestampToLocalCalendarDateString(timestamp), value: temperature
  })))
  let { shownPhaseType } = applicationState

  const statisticsCard = appendElement(parentElement, 'div', 'bt-cycle-overview-card bt-phase-statistics')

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

    const shownSymptoms = phaseSummary.phases.find((onePhase) => onePhase.type === shownPhaseType).symptoms
      .filter((oneSymptom) => oneSymptom.sourceType === sourceType)
    for (const oneSymptom of shownSymptoms) {
      appendRow(groupElement, oneSymptom.symptomName, 'in ' + oneSymptom.cyclesWithSymptom + ' of ' + oneSymptom.cycleCount + ' cycles',
        describeHowOften(oneSymptom), describeDays(oneSymptom))
    }
    const averageTemperature = sourceType === 'topic' ? averageTemperatures[shownPhaseType] : null
    if (averageTemperature) {
      const { averageValue, readingCount } = averageTemperature
      appendRow(groupElement, 'Temperature', 'from ' + readingCount + (readingCount === 1 ? ' reading' : ' readings'),
        'average ' + averageValue + '\u00a0°' + temperatureUnit)
    }
    if (shownSymptoms.length === 0 && !averageTemperature) {
      appendElement(groupElement, 'p', 'bt-cycle-overview-note', (sourceType === 'topic' && emptyTopicsText) || NOTHING_REPEATED_TEXT)
    }
  }

  function rerenderStatistics() {
    statisticsCard.replaceChildren()
    appendElement(statisticsCard, 'h3', 'bt-cycle-overview-day-title', titleText)
    if (phaseSummary.countedCycleCount < minimumCycles) {
      appendElement(statisticsCard, 'p', 'bt-cycle-overview-note',
        'This needs at least ' + minimumCycles + ' finished cycles. You have ' + phaseSummary.countedCycleCount + '.')
      return
    }

    const phaseButtonRow = appendElement(statisticsCard, 'div', 'bt-cycle-reports-phase-row')
    for (const { type } of phaseSummary.phases) {
      const phaseButton = appendElement(phaseButtonRow, 'button',
        'bt-cycle-reports-phase-button bt-cycle-overview-phase--' + type, PHASE_DISPLAY_NAMES[type])
      phaseButton.setAttribute('aria-pressed', String(type === shownPhaseType))
      phaseButton.addEventListener('click', function showPhase() {
        shownPhaseType = type
        eventCallbacks.onPhaseShown(type)
        rerenderStatistics()
      })
    }
    appendGroup('cycle', 'Cycle symptoms')
    if (showsTopics) appendGroup('topic', 'Topics')

    const countNote = appendElement(statisticsCard, 'p', 'bt-cycle-overview-note',
      'From ' + phaseSummary.countedCycleCount + ' finished cycles. Shown once something has happened in at least '
        + minimumCycles + ' of them. Phases are estimated from your period dates.')
    eventCallbacks.appendSourceNumber(countNote, 'phases')
    if (phaseSummary.predictedCycleCount > 0) {
      appendElement(statisticsCard, 'p', 'bt-cycle-overview-note',
        phaseSummary.predictedCycleCount + ' of them start or end with an estimated period.')
    }
  }
  rerenderStatistics()
}
