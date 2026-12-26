// Calendar tab of "My ☾ycle" (locked design, 2026-12-03): one month, with each
// phase as a continuous bar behind the dates. Solid: logged. Striped:
// estimated. Faint: still to come. No bar where the phase is not known.
// Likely ovulation is a dashed overlay, with a note that it is only an estimate.
//
// Signature: renderCycleCalendarTab(parentElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cyclePhases, cycleStatus, todayDate }
//   eventCallbacks:   { onDayRequested(calendarDate) }

import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { calculateCyclePattern } from '../../../cycles/calculateCyclePattern.js'
import { listLikelyOvulationDays } from '../../../cycles/listLikelyOvulationDays.js'
import { pickNextPeriodExplanationId } from '../../../cycles/pickNextPeriodExplanationId.js'
import { pickPhaseExplanationId } from '../../../cycles/pickPhaseExplanationId.js'
import { readPredictAheadDays } from '../../../cycles/readPredictAheadDays.js'
import { formatCalendarDateRange } from '../../formatting/formatCalendarDateRange.js'
import { formatMonthAndYear } from '../../formatting/formatMonthAndYear.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'
import { createSourceNumbers } from '../../widgets/sourceNumbers/createSourceNumbers.js'

const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const LEGEND_PHASES = [['menstrual', 'Menstrual'], ['follicular', 'Follicular'], ['luteal', 'Luteal']]
const OVULATION_NOTE_TEXT = 'Likely ovulation is only an estimate from your dates. Don’t rely on it to prevent or plan a pregnancy.'
const DATE_SOURCE_TEXT_BY_TIMING_MODE = {
  fixed: 'Dates are based on your numbers.',
  adapt: 'Dates start from your numbers and adapt to your logs.',
  logsOnly: 'Dates are estimated from your logs.'
}

// An expected period without a known length covers only its first day.
function findLastShownDate(phase, todayDate) {
  if (phase.endDate) return phase.endDate
  return phase.state === 'future' ? phase.startDate : todayDate
}

const findCurrentPhase = (cyclePhases) => cyclePhases.find((onePhase) => onePhase.state === 'current')
const checkWhetherPhaseIsEstimated = (phase) => Boolean(phase) && phase.type !== 'unknown' && (phase.startIsEstimated || phase.endIsEstimated)

function describeToday(cyclePhases) {
  const currentPhase = findCurrentPhase(cyclePhases)
  if (!currentPhase || currentPhase.type === 'unknown') return 'Today: phase not known'
  const phaseName = LEGEND_PHASES.find(([phaseType]) => phaseType === currentPhase.type)[1]
  return 'Today: ' + phaseName + ', '
    + (currentPhase.startIsEstimated ? '~' : '') + formatShortCalendarDate(currentPhase.startDate)
    + (currentPhase.endDate ? ' → ' + (currentPhase.endIsEstimated ? '~' : '') + formatShortCalendarDate(currentPhase.endDate) : '')
    + (checkWhetherPhaseIsEstimated(currentPhase) ? ' *estimated' : '')
}

function describeDateSource(cycle, cycleStatus) {
  if (cycleStatus.isNotHavingPeriods) return 'Not having periods.'
  if (cycle.predictionsAreShown === false) return 'Predictions are turned off in settings.'
  if (!cycleStatus.nextPeriodEarliestDate) {
    return calculateCyclePattern(cycle.periods || [], cycle)
      ? 'Predictions go up to ' + readPredictAheadDays(cycle) + ' days past your last known period.'
      : 'No dates to predict from yet.'
  }
  const expectedRangeText = formatCalendarDateRange(cycleStatus.nextPeriodEarliestDate, cycleStatus.nextPeriodLatestDate)
  return DATE_SOURCE_TEXT_BY_TIMING_MODE[cycle.timingMode] + ' Next period expected ' + expectedRangeText + '.'
}

export function renderCycleCalendarTab(parentElement, applicationState, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const { cycle, cyclePhases, cycleStatus, todayDate } = applicationState
  const firstMonthText = (cyclePhases.length > 0 ? cyclePhases[0].startDate : todayDate).slice(0, 7)
  const lastPhase = cyclePhases[cyclePhases.length - 1]
  const lastMonthText = (lastPhase ? findLastShownDate(lastPhase, todayDate) : todayDate).slice(0, 7)
  const likelyOvulationDays = listLikelyOvulationDays(cyclePhases, cycle)
  let shownMonthFirstDate = todayDate.slice(0, 7) + '-01'

  const calendarCard = ownerDocument.createElement('div')
  calendarCard.className = 'bt-cycle-calendar'
  parentElement.appendChild(calendarCard)

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  function appendMonthArrow(headerRow, arrowText, accessibleLabel, isDisabled, findOtherMonthDate) {
    const arrowButton = appendElement(headerRow, 'button', 'bt-calendar-day-picker-month-arrow', arrowText)
    arrowButton.setAttribute('aria-label', accessibleLabel)
    arrowButton.disabled = isDisabled
    arrowButton.addEventListener('click', function showOtherMonth() {
      shownMonthFirstDate = findOtherMonthDate().slice(0, 7) + '-01'
      rerenderMonth()
    })
  }

  function appendDay(dayGrid, calendarDate) {
    const dayButton = appendElement(dayGrid, 'button', 'bt-cycle-calendar-day')
    dayButton.setAttribute('data-calendar-date', calendarDate)
    dayButton.setAttribute('aria-label', formatShortCalendarDate(calendarDate))
    if (calendarDate === todayDate) dayButton.setAttribute('aria-current', 'date')
    dayButton.addEventListener('click', () => eventCallbacks.onDayRequested(calendarDate))

    const dayPhase = cyclePhases.find(
      (onePhase) => onePhase.startDate <= calendarDate && calendarDate <= findLastShownDate(onePhase, todayDate)
    )
    dayButton.disabled = calendarDate > todayDate
    if (dayPhase && dayPhase.type !== 'unknown') {
      let certaintyName = 'estimated'
      if (dayPhase.lastFlowDate && calendarDate <= dayPhase.lastFlowDate) certaintyName = 'logged'
      else if (calendarDate > todayDate) certaintyName = 'expected'
      const barClassNames = [
        'bt-cycle-calendar-bar', 'bt-cycle-overview-phase--' + dayPhase.type, 'bt-cycle-calendar-bar--' + certaintyName
      ]
      if (calendarDate === dayPhase.startDate) barClassNames.push('bt-cycle-calendar-bar--start')
      if (calendarDate === findLastShownDate(dayPhase, todayDate)) barClassNames.push('bt-cycle-calendar-bar--end')
      appendElement(dayButton, 'span', barClassNames.join(' '))
    }
    const ovulationSpan = likelyOvulationDays.find((oneSpan) => oneSpan.startDate <= calendarDate && calendarDate <= oneSpan.endDate)
    if (ovulationSpan) {
      appendElement(dayButton, 'span', 'bt-cycle-calendar-ovulation'
        + (calendarDate === ovulationSpan.startDate ? ' bt-cycle-calendar-ovulation--start' : '')
        + (calendarDate === ovulationSpan.endDate ? ' bt-cycle-calendar-ovulation--end' : ''))
    }
    appendElement(dayButton, 'span', 'bt-cycle-calendar-tile', String(Number(calendarDate.slice(8))))
    return dayButton
  }

  function rerenderMonth() {
    calendarCard.replaceChildren()
    const appendSourceNumber = createSourceNumbers(calendarCard)
    const todayLine = appendElement(calendarCard, 'p', 'bt-cycle-calendar-today-line', describeToday(cyclePhases))
    const currentPhase = findCurrentPhase(cyclePhases)
    if (checkWhetherPhaseIsEstimated(currentPhase)) {
      appendSourceNumber(todayLine, pickPhaseExplanationId(currentPhase.type, currentPhase.cycleStartIsPredicted, cycle))
    }

    const shownMonthText = shownMonthFirstDate.slice(0, 7)
    const headerRow = appendElement(calendarCard, 'div', 'bt-calendar-day-picker-header')
    appendMonthArrow(headerRow, '‹', 'Previous month', shownMonthText <= firstMonthText,
      () => addCalendarDaysToDateString(shownMonthFirstDate, -1))
    appendElement(headerRow, 'span', 'bt-calendar-day-picker-month-title', formatMonthAndYear(shownMonthFirstDate))
    appendMonthArrow(headerRow, '›', 'Next month', shownMonthText >= lastMonthText,
      () => addCalendarDaysToDateString(shownMonthFirstDate, 31))

    const dayGrid = appendElement(calendarCard, 'div', 'bt-cycle-calendar-grid')
    for (const oneInitial of WEEKDAY_INITIALS) {
      appendElement(dayGrid, 'span', 'bt-calendar-day-picker-weekday', oneInitial)
    }
    let calendarDate = shownMonthFirstDate
    while (calendarDate.slice(0, 7) === shownMonthText) {
      const dayButton = appendDay(dayGrid, calendarDate)
      if (calendarDate === shownMonthFirstDate) {
        dayButton.style.gridColumnStart = String(new Date(calendarDate + 'T00:00:00Z').getUTCDay() + 1)
      }
      calendarDate = addCalendarDaysToDateString(calendarDate, 1)
    }

    const legendRow = appendElement(calendarCard, 'div', 'bt-cycle-calendar-legend')
    for (const [phaseType, phaseName] of LEGEND_PHASES) {
      const legendItem = appendElement(legendRow, 'span', 'bt-cycle-calendar-legend-item')
      appendElement(legendItem, 'i', 'bt-cycle-calendar-legend-swatch bt-cycle-overview-phase--' + phaseType)
      appendElement(legendItem, 'span', '', phaseName)
    }
    if (likelyOvulationDays.length > 0) {
      const ovulationLegend = appendElement(legendRow, 'span', 'bt-cycle-calendar-legend-item')
      appendElement(ovulationLegend, 'i', 'bt-cycle-calendar-legend-swatch bt-cycle-calendar-legend-swatch--ovulation')
      appendElement(ovulationLegend, 'span', '', 'Likely ovulation')
    }
    const dateSourceNote = appendElement(calendarCard, 'p', 'bt-cycle-overview-note', describeDateSource(cycle, cycleStatus))
    if (cycleStatus.nextPeriodEarliestDate) appendSourceNumber(dateSourceNote, pickNextPeriodExplanationId(cycle))
    if (likelyOvulationDays.length > 0) {
      appendSourceNumber(appendElement(calendarCard, 'p', 'bt-cycle-overview-note', OVULATION_NOTE_TEXT), 'likelyOvulation')
    }
  }
  rerenderMonth()
}
