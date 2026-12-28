// Calendar tab of "My ☾ycle" (locked design, 2026-12-27): one month, with each
// phase as a continuous bar behind the dates. Solid: given by the user. Faint:
// an estimate, passed or still to come. No bar where the phase is not known.
// An estimated period start has a circle; the circles around it get thinner over
// the days it may be off. Ovulation is a dashed outline. "Not having periods" is
// gray lines instead of an estimate.
//
// Signature: renderCycleCalendarTab(parentElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cyclePhases, cycleStatus, todayDate }
//   eventCallbacks:   { onDayRequested(calendarDate),
//                       onEstimateRequested(startDate): an estimated period was tapped }

import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { calculateCyclePattern } from '../../../cycles/calculateCyclePattern.js'
import { countCalendarDaysBetweenDateStrings } from '../../../cycles/countCalendarDaysBetweenDateStrings.js'
import { findRecordedBreakOnDate } from '../../../cycles/findRecordedBreakOnDate.js'
import { listEstimatedPeriodStarts } from '../../../cycles/listEstimatedPeriodStarts.js'
import { listLikelyOvulationDays } from '../../../cycles/listLikelyOvulationDays.js'
import { readPredictAheadDays } from '../../../cycles/readPredictAheadDays.js'
import { formatMonthAndYear } from '../../formatting/formatMonthAndYear.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'
import { buildDashedCircleSvgMarkup } from '../../widgets/dashedCircle/buildDashedCircleSvgMarkup.js'
import { createSourceNumbers } from '../../widgets/sourceNumbers/createSourceNumbers.js'

const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const PHASE_NAMES = { menstrual: 'Period', follicular: 'Follicular', luteal: 'Luteal' }
const FOOTNOTE_TEXT = '* Estimates based on your averages and published research.'
const START_CIRCLE = { diameter: 40, lineWidth: 4, dashCount: 11 }
const MARGIN_CIRCLE = { diameter: 35, dashCount: 10 }
const THICKEST_MARGIN_LINE = 2.5
const THINNEST_MARGIN_LINE = 1

// An estimated period without a known length covers only its first day.
function findLastShownDate(phase, todayDate) {
  if (phase.endDate) return phase.endDate
  return phase.state === 'future' ? phase.startDate : todayDate
}

const checkWhetherSpanIncludes = (oneSpan, calendarDate) => oneSpan.startDate <= calendarDate && calendarDate <= oneSpan.endDate

// The estimated start this day may turn out to be, with how close it is to it:
// 1 right beside it, 0 on the last day of the margin. null if there is none.
function findStartNearDate(estimatedStarts, calendarDate) {
  const nearbyStarts = estimatedStarts
    .filter((oneStart) => oneStart.earliestDate <= calendarDate && calendarDate <= oneStart.latestDate)
    .map(({ startDate, earliestDate, latestDate }) => {
      const distance = Math.abs(countCalendarDaysBetweenDateStrings(startDate, calendarDate))
      const marginDays = Math.abs(countCalendarDaysBetweenDateStrings(startDate, calendarDate < startDate ? earliestDate : latestDate))
      return { distance, closeness: marginDays > 1 ? (marginDays - distance) / (marginDays - 1) : 1 }
    })
  return nearbyStarts.sort((leftStart, rightStart) => leftStart.distance - rightStart.distance)[0] || null
}

// null when a next period is known.
function describeMissingNextPeriod(cycle, cycleStatus) {
  if (cycleStatus.isNotHavingPeriods) return 'Not having periods.'
  if (cycle.predictionsAreShown === false) return 'Estimated periods are turned off in settings.'
  if (cycleStatus.nextPeriodEarliestDate) return null
  return calculateCyclePattern(cycle.periods || [], cycle)
    ? 'Estimates go up to ' + readPredictAheadDays(cycle) + ' days past your last known period.'
    : 'No dates to estimate from yet.'
}

export function renderCycleCalendarTab(parentElement, applicationState, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const { cycle, cyclePhases, cycleStatus, todayDate } = applicationState
  const firstMonthText = (cyclePhases.length > 0 ? cyclePhases[0].startDate : todayDate).slice(0, 7)
  const lastPhase = cyclePhases[cyclePhases.length - 1]
  const lastMonthText = (lastPhase ? findLastShownDate(lastPhase, todayDate) : todayDate).slice(0, 7)
  const ovulationSpans = listLikelyOvulationDays(cyclePhases, cycle)
  const estimatedStarts = listEstimatedPeriodStarts(cyclePhases, cycle, todayDate)
  const hasEstimates = cyclePhases.some(
    ({ type, startIsEstimated, endIsEstimated }) => type === 'follicular' || type === 'luteal' || (type === 'menstrual' && (startIsEstimated || endIsEstimated))
  )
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

  function appendStar(containerElement) {
    const starElement = appendElement(containerElement, 'span', '', '*')
    starElement.setAttribute('role', 'img')
    starElement.setAttribute('aria-label', 'estimated')
  }

  function appendTodayLine() {
    if (cycleStatus.isNotHavingPeriods) {
      appendElement(calendarCard, 'p', 'bt-cycle-calendar-today-line', 'Today: not having periods')
      return
    }
    const currentPhase = cyclePhases.find((onePhase) => onePhase.state === 'current')
    if (!currentPhase || !PHASE_NAMES[currentPhase.type]) {
      appendElement(calendarCard, 'p', 'bt-cycle-calendar-today-line', 'Today: phase not known')
      return
    }
    const todayLine = appendElement(calendarCard, 'p', 'bt-cycle-calendar-today-line', 'Today: ' + PHASE_NAMES[currentPhase.type])
    if (cycleStatus.phaseIsEstimated) appendStar(todayLine)
    todayLine.append(', ' + formatShortCalendarDate(currentPhase.startDate)
      + (currentPhase.endDate ? ' → ' + formatShortCalendarDate(currentPhase.endDate) : ''))
    // During a logged period only its last day can be an estimate.
    if (!cycleStatus.phaseIsEstimated && currentPhase.endDate && currentPhase.endIsEstimated) appendStar(todayLine)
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

  function appendCircle(dayButton, { distance, closeness }) {
    dayButton.classList.add('bt-cycle-calendar-day--near-start')
    const circleElement = appendElement(dayButton, 'span', 'bt-cycle-calendar-circle' + (distance === 0 ? ' bt-cycle-calendar-circle--start' : ''))
    circleElement.innerHTML = buildDashedCircleSvgMarkup(distance === 0 ? START_CIRCLE : {
      ...MARGIN_CIRCLE, lineWidth: THINNEST_MARGIN_LINE + closeness * (THICKEST_MARGIN_LINE - THINNEST_MARGIN_LINE)
    })
    circleElement.style.setProperty('--circle-closeness', String(closeness))
  }

  function appendDay(dayGrid, calendarDate) {
    const dayButton = appendElement(dayGrid, 'button', 'bt-cycle-calendar-day')
    dayButton.setAttribute('data-calendar-date', calendarDate)
    if (calendarDate === todayDate) dayButton.setAttribute('aria-current', 'date')
    const labelParts = [formatShortCalendarDate(calendarDate)]
    const dayPhase = cyclePhases.find((onePhase) => checkWhetherSpanIncludes(
      { startDate: onePhase.startDate, endDate: findLastShownDate(onePhase, todayDate) }, calendarDate
    ))
    const isLogged = Boolean(dayPhase && dayPhase.lastFlowDate) && calendarDate <= dayPhase.lastFlowDate
    const recordedBreak = !isLogged && calendarDate <= todayDate ? findRecordedBreakOnDate(cycle, calendarDate) : null
    const hasBar = Boolean(dayPhase && PHASE_NAMES[dayPhase.type]) && !recordedBreak
    const isEstimatedPeriod = hasBar && dayPhase.type === 'menstrual' && dayPhase.cycleStartIsPredicted
    dayButton.disabled = calendarDate > todayDate && !isEstimatedPeriod
    dayButton.addEventListener('click', () => (isEstimatedPeriod
      ? eventCallbacks.onEstimateRequested(dayPhase.startDate)
      : eventCallbacks.onDayRequested(calendarDate)))
    if (recordedBreak) {
      appendElement(dayButton, 'span', 'bt-cycle-calendar-no-periods'
        + (calendarDate === recordedBreak.startDate ? ' bt-cycle-calendar-bar--start' : '')
        + (calendarDate === recordedBreak.endDate ? ' bt-cycle-calendar-bar--end' : ''))
      labelParts.push('not having periods', 'logged')
    }
    const nearbyStart = hasBar && !isLogged ? findStartNearDate(estimatedStarts, calendarDate) : null
    if (hasBar) {
      appendElement(dayButton, 'span', 'bt-cycle-calendar-bar bt-cycle-overview-phase--' + dayPhase.type
        + ' bt-cycle-calendar-bar--' + (isLogged ? 'logged' : 'estimated')
        + (calendarDate === dayPhase.startDate ? ' bt-cycle-calendar-bar--start' : '')
        + (calendarDate === findLastShownDate(dayPhase, todayDate) ? ' bt-cycle-calendar-bar--end' : ''))
      if (nearbyStart) labelParts.push(nearbyStart.distance === 0 ? 'period start' : 'period may start')
      else labelParts.push(PHASE_NAMES[dayPhase.type].toLowerCase())
    }
    const ovulationSpan = !recordedBreak && ovulationSpans.find((oneSpan) => checkWhetherSpanIncludes(oneSpan, calendarDate))
    if (ovulationSpan) {
      appendElement(dayButton, 'span', 'bt-cycle-calendar-ovulation'
        + (calendarDate === ovulationSpan.startDate ? ' bt-cycle-calendar-ovulation--start' : '')
        + (calendarDate === ovulationSpan.endDate ? ' bt-cycle-calendar-ovulation--end' : ''))
      labelParts.push('ovulation')
    }
    if (nearbyStart) appendCircle(dayButton, nearbyStart)
    if (hasBar) labelParts.push(isLogged ? 'logged' : 'estimated')
    dayButton.setAttribute('aria-label', labelParts.join(', '))
    appendElement(dayButton, 'span', 'bt-cycle-calendar-tile', String(Number(calendarDate.slice(8))))
    return dayButton
  }

  function appendLegendGroup(legendElement, groupName) {
    const groupElement = appendElement(legendElement, 'div', 'bt-cycle-calendar-legend-group')
    appendElement(groupElement, 'b', 'bt-cycle-calendar-legend-name', groupName)
    return function appendLegendItem(itemName, swatchClassName) {
      const legendItem = appendElement(groupElement, 'span', 'bt-cycle-calendar-legend-item')
      const swatchElement = appendElement(legendItem, 'i', 'bt-cycle-calendar-legend-swatch ' + swatchClassName)
      appendElement(legendItem, 'span', '', itemName)
      return swatchElement
    }
  }

  function appendLegend() {
    const legendElement = appendElement(calendarCard, 'div', 'bt-cycle-calendar-legend')
    const appendLogged = appendLegendGroup(legendElement, 'Logged')
    appendLogged('Period', 'bt-cycle-overview-phase--menstrual bt-cycle-calendar-bar--logged')
    if ((cycle.recordedBreaks || []).length > 0) appendLogged('No periods', 'bt-cycle-calendar-legend-swatch--no-periods')
    if (!hasEstimates) return
    const appendEstimate = appendLegendGroup(legendElement, 'Estimates*')
    appendEstimate('Period', 'bt-cycle-overview-phase--menstrual bt-cycle-calendar-bar--estimated')
    if (estimatedStarts.length > 0) {
      const smallCircle = buildDashedCircleSvgMarkup({ diameter: 10, lineWidth: 1, dashCount: 6 })
      appendEstimate('Period start', 'bt-cycle-calendar-legend-swatch--start').innerHTML = smallCircle
        + buildDashedCircleSvgMarkup({ diameter: 14, lineWidth: 2.5, dashCount: 7 }) + smallCircle
    }
    appendEstimate('Follicular', 'bt-cycle-overview-phase--follicular bt-cycle-calendar-bar--estimated')
    appendEstimate('Luteal', 'bt-cycle-overview-phase--luteal bt-cycle-calendar-bar--estimated'
      + (estimatedStarts.length > 0 ? ' bt-cycle-calendar-legend-swatch--below-start' : ''))
    if (ovulationSpans.length > 0) appendEstimate('Ovulation', 'bt-cycle-calendar-legend-swatch--ovulation')
  }

  function rerenderMonth() {
    calendarCard.replaceChildren()
    const appendSourceNumber = createSourceNumbers(calendarCard)
    appendTodayLine()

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

    appendLegend()
    const missingNextPeriodText = describeMissingNextPeriod(cycle, cycleStatus)
    if (missingNextPeriodText) appendElement(calendarCard, 'p', 'bt-cycle-overview-note', missingNextPeriodText)
    if (hasEstimates) {
      appendSourceNumber(appendElement(calendarCard, 'p', 'bt-cycle-overview-note', FOOTNOTE_TEXT), 'calendarEstimates')
    }
  }
  rerenderMonth()
}
