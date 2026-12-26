// Symptoms by phase: which symptoms tend to happen in which phase,
// counted across finished cycles (see summarizeSymptomsByPhase). Always shows
// the count, never only an average.
//
// Signature: renderPhaseSymptomsReport(parentElement, applicationState)
//   applicationState: { cycle, cyclePhases, listedItems (see listOverviewItems),
//                       temperatureReadings (see listTemperatureReadings), temperatureUnit }

import { averageReadingsByPhase } from '../../../cycles/averageReadingsByPhase.js'
import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { listCycleRoundsFromPhases } from '../../../cycles/listCycleRoundsFromPhases.js'
import { summarizeSymptomsByPhase } from '../../../cycles/summarizeSymptomsByPhase.js'
import { loadMenstrualCyclePolicyRuleValuesById } from '../../../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { createSourceNumbers } from '../../widgets/sourceNumbers/createSourceNumbers.js'

const PHASE_DISPLAY_NAMES = { menstrual: 'Menstrual', follicular: 'Follicular', luteal: 'Luteal' }

function describeSymptom(symptomSummary) {
  if (symptomSummary.averageValue !== null) return symptomSummary.symptomName + ' · average ' + symptomSummary.averageValue
  if (symptomSummary.usualChoice !== null) return symptomSummary.symptomName + ' · usually ' + symptomSummary.usualChoice
  return symptomSummary.symptomName
}

function describeDays({ firstDayOfPhase, lastDayOfPhase }) {
  return (firstDayOfPhase === lastDayOfPhase ? 'day ' + firstDayOfPhase : 'days ' + firstDayOfPhase + '–' + lastDayOfPhase)
    + ' of this phase'
}

export function renderPhaseSymptomsReport(parentElement, applicationState) {
  const ownerDocument = parentElement.ownerDocument
  const { cycle, cyclePhases, listedItems, temperatureReadings, temperatureUnit } = applicationState
  const cycleRounds = listCycleRoundsFromPhases(cyclePhases, cycle.periods)
  const phaseSummary = summarizeSymptomsByPhase(cyclePhases, cycleRounds, listedItems)
  const averageTemperatures = averageReadingsByPhase(cyclePhases, cycleRounds, temperatureReadings.map(({ timestamp, temperature }) => ({
    calendarDate: convertIsoTimestampToLocalCalendarDateString(timestamp), value: temperature
  })))
  const minimumCycles = loadMenstrualCyclePolicyRuleValuesById('menstrual.phaseSummary.minimumCyclesWithSymptom').count
  let shownPhaseType = 'menstrual'

  const reportsCard = ownerDocument.createElement('div')
  reportsCard.className = 'bt-cycle-overview-card'
  parentElement.appendChild(reportsCard)

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  function rerenderTab() {
    reportsCard.replaceChildren()
    appendElement(reportsCard, 'h3', 'bt-cycle-overview-day-title', 'What tends to happen when')
    if (phaseSummary.countedCycleCount < minimumCycles) {
      appendElement(reportsCard, 'p', 'bt-cycle-overview-note',
        'This needs at least ' + minimumCycles + ' finished cycles. You have ' + phaseSummary.countedCycleCount + '.')
      return
    }

    const phaseButtonRow = appendElement(reportsCard, 'div', 'bt-cycle-reports-phase-row')
    for (const onePhase of phaseSummary.phases) {
      const phaseButton = appendElement(phaseButtonRow, 'button',
        'bt-cycle-reports-phase-button bt-cycle-overview-phase--' + onePhase.type, PHASE_DISPLAY_NAMES[onePhase.type])
      phaseButton.setAttribute('aria-pressed', String(onePhase.type === shownPhaseType))
      phaseButton.addEventListener('click', function showPhase() {
        shownPhaseType = onePhase.type
        rerenderTab()
      })
    }

    const shownSymptoms = phaseSummary.phases.find((onePhase) => onePhase.type === shownPhaseType).symptoms
    const averageTemperature = averageTemperatures[shownPhaseType]
    if (shownSymptoms.length === 0) {
      appendElement(reportsCard, 'p', 'bt-cycle-overview-note', 'Nothing has repeated in this phase yet.')
    }
    for (const oneSymptom of shownSymptoms) {
      const symptomRow = appendElement(reportsCard, 'div', 'bt-cycle-reports-row')
      appendElement(symptomRow, 'span', 'bt-cycle-overview-item-title', describeSymptom(oneSymptom))
      appendElement(symptomRow, 'span', 'bt-cycle-reports-count',
        'in ' + oneSymptom.cyclesWithSymptom + ' of ' + oneSymptom.cycleCount + ' cycles')
      appendElement(symptomRow, 'span', 'bt-cycle-reports-days', describeDays(oneSymptom))
    }
    if (averageTemperature) {
      const { averageValue, readingCount } = averageTemperature
      const temperatureRow = appendElement(reportsCard, 'div', 'bt-cycle-reports-row')
      appendElement(temperatureRow, 'span', 'bt-cycle-overview-item-title', 'Temperature · average ' + averageValue + '\u00a0°' + temperatureUnit)
      appendElement(temperatureRow, 'span', 'bt-cycle-reports-count', 'from ' + readingCount + (readingCount === 1 ? ' reading' : ' readings'))
    }
    const countNote = appendElement(reportsCard, 'p', 'bt-cycle-overview-note',
      'From ' + phaseSummary.countedCycleCount + ' finished cycles. Shown once something has happened in at least '
        + minimumCycles + ' of them. Phases are estimated from your period dates.')
    createSourceNumbers(reportsCard)(countNote, 'phases')
    if (phaseSummary.predictedCycleCount > 0) {
      appendElement(reportsCard, 'p', 'bt-cycle-overview-note',
        phaseSummary.predictedCycleCount + ' of them start or end with a predicted period.')
    }
  }
  rerenderTab()
}
