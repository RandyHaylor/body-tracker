// One month of the cycle, for looking and for entering (user, 2026-12-29). Full weeks:
// the days of the months beside it are there too, fainter.
//   Looking:  each phase is a bar behind the days; solid: marked by the person, faint: an
//             estimate, passed or still to come. A day with entries has a box around its
//             number, a spotting day dots in it. An estimated period start has a circle,
//             with thinner ones for the days it may be off; ovulation a dashed outline;
//             "Not having periods" gray lines.
//   chosenDate: the day something is entered for; everything else fades.
//   markedDays: { markedDates, referenceDates (the other kind, only a border), isSpotting }:
//             the days are being marked, and nothing else shows.
//
// Signature: renderCycleMonth(parentElement, monthState, { onDayTapped(calendarDate), onMonthShown(firstDate),
//   onLegendRequested?(): a Legend button is between the month and the next arrow; only shown in landscape })
//   monthState: { cycle, cyclePhases, todayDate, shownMonthFirstDate, earliestMonthFirstDate,
//                 datesWithEntries, spottingDates (both Sets), chosenDate?, markedDays?, cycleWords,
//                 isOnlyMonth?: no other month can be shown }

import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from '../../../cycles/countCalendarDaysBetweenDateStrings.js'
import { findRecordedBreakOnDate } from '../../../cycles/findRecordedBreakOnDate.js'
import { listEstimatedPeriodStarts } from '../../../cycles/listEstimatedPeriodStarts.js'
import { listLikelyOvulationDays } from '../../../cycles/listLikelyOvulationDays.js'
import { formatMonthAndYear } from '../../formatting/formatMonthAndYear.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'
import { buildDashedCircleSvgMarkup } from '../../widgets/dashedCircle/buildDashedCircleSvgMarkup.js'
import { findStartNearDate } from './findStartNearDate.js'

const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const PHASE_WORD_NAMES = { menstrual: 'period', follicular: 'follicular', luteal: 'luteal' }
const START_CIRCLE = { diameter: 40, lineWidth: 4, dashCount: 11 }
const MARGIN_CIRCLE = { diameter: 35, dashCount: 10 }
const THICKEST_MARGIN_LINE = 2.5
const THINNEST_MARGIN_LINE = 1

const readWeekdayIndex = (calendarDate) => new Date(calendarDate + 'T00:00:00Z').getUTCDay()
const includesDate = ({ startDate, endDate }, calendarDate) => startDate <= calendarDate && calendarDate <= endDate

// An estimated period without a known length covers only its first day.
function findLastShownDate(phase, todayDate) {
  if (phase.endDate) return phase.endDate
  return phase.state === 'future' ? phase.startDate : todayDate
}

function listDatesOfWeeks(monthFirstDate) {
  const firstDate = addCalendarDaysToDateString(monthFirstDate, -readWeekdayIndex(monthFirstDate))
  const nextMonthFirstDate = addCalendarDaysToDateString(monthFirstDate, 31).slice(0, 7) + '-01'
  const dayCount = Math.ceil(countCalendarDaysBetweenDateStrings(firstDate, nextMonthFirstDate) / 7) * 7
  return Array.from({ length: dayCount }, (unusedValue, dayIndex) => addCalendarDaysToDateString(firstDate, dayIndex))
}

export function renderCycleMonth(parentElement, monthState, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const { cycle, cyclePhases, todayDate, shownMonthFirstDate, earliestMonthFirstDate, datesWithEntries, spottingDates, chosenDate, markedDays, cycleWords, isOnlyMonth = false } = monthState
  const isLooking = !chosenDate && !markedDays
  const ovulationSpans = markedDays ? [] : listLikelyOvulationDays(cyclePhases, cycle)
  const estimatedStarts = markedDays ? [] : listEstimatedPeriodStarts(cyclePhases, cycle, todayDate)
  const lastPhase = cyclePhases.at(-1)
  const latestDate = isLooking && lastPhase ? findLastShownDate(lastPhase, todayDate) : todayDate

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const monthElement = appendElement(parentElement, 'div', 'bt-cycle-month'
    + (chosenDate ? ' bt-cycle-month--entering' : '') + (markedDays ? ' bt-cycle-month--marking' : ''))

  function appendMonthArrow(headerRow, arrowText, accessibleLabel, isDisabled, dayShift) {
    const arrowButton = appendElement(headerRow, 'button', 'bt-cycle-month-arrow', arrowText)
    arrowButton.setAttribute('aria-label', accessibleLabel)
    arrowButton.disabled = isDisabled
    arrowButton.addEventListener('click', () => eventCallbacks.onMonthShown(addCalendarDaysToDateString(shownMonthFirstDate, dayShift).slice(0, 7) + '-01'))
  }

  function appendPhaseMarks(dayButton, calendarDate, labelParts) {
    const dayPhase = cyclePhases.find((onePhase) => includesDate({ startDate: onePhase.startDate, endDate: findLastShownDate(onePhase, todayDate) }, calendarDate))
    const isMarked = Boolean(dayPhase && dayPhase.lastFlowDate) && calendarDate <= dayPhase.lastFlowDate
    const recordedBreak = !isMarked && calendarDate <= todayDate ? findRecordedBreakOnDate(cycle, calendarDate) : null
    const hasBar = Boolean(dayPhase && PHASE_WORD_NAMES[dayPhase.type]) && !recordedBreak
    const buildEdges = ({ startDate, endDate }, className) => (calendarDate === startDate ? ' ' + className + '--start' : '') + (calendarDate === endDate ? ' ' + className + '--end' : '')
    if (recordedBreak) {
      appendElement(dayButton, 'span', 'bt-cycle-calendar-no-periods' + buildEdges(recordedBreak, 'bt-cycle-calendar-bar'))
      labelParts.push(cycleWords.notHavingPeriods.toLowerCase())
    }
    const nearbyStart = hasBar && !isMarked ? findStartNearDate(estimatedStarts, calendarDate) : null
    if (hasBar) {
      appendElement(dayButton, 'span', 'bt-cycle-calendar-bar bt-cycle-overview-phase--' + dayPhase.type + ' bt-cycle-calendar-bar--' + (isMarked ? 'logged' : 'estimated')
        + buildEdges({ startDate: dayPhase.startDate, endDate: findLastShownDate(dayPhase, todayDate) }, 'bt-cycle-calendar-bar'))
      const phaseWord = cycleWords[PHASE_WORD_NAMES[dayPhase.type]].toLowerCase()
      if (nearbyStart) labelParts.push(cycleWords.period.toLowerCase() + (nearbyStart.distance === 0 ? ' start' : ' may start'), 'estimated')
      else labelParts.push(phaseWord, ...(isMarked ? [] : ['estimated']))
    }
    const ovulationSpan = !recordedBreak && ovulationSpans.find((oneSpan) => includesDate(oneSpan, calendarDate))
    if (ovulationSpan) {
      appendElement(dayButton, 'span', 'bt-cycle-calendar-ovulation' + buildEdges(ovulationSpan, 'bt-cycle-calendar-ovulation'))
      labelParts.push(cycleWords.ovulation.toLowerCase(), 'estimated')
    }
    if (!nearbyStart) return
    const { distance, closeness } = nearbyStart
    const circleElement = appendElement(dayButton, 'span', 'bt-cycle-calendar-circle' + (distance === 0 ? ' bt-cycle-calendar-circle--start' : ''))
    circleElement.innerHTML = buildDashedCircleSvgMarkup(distance === 0 ? START_CIRCLE : {
      ...MARGIN_CIRCLE, lineWidth: THINNEST_MARGIN_LINE + closeness * (THICKEST_MARGIN_LINE - THINNEST_MARGIN_LINE)
    })
    circleElement.style.setProperty('--circle-closeness', String(closeness))
  }

  function appendDay(dayGrid, calendarDate) {
    const dayButton = appendElement(dayGrid, 'button', 'bt-cycle-calendar-day')
    const labelParts = [formatShortCalendarDate(calendarDate)]
    const hasEntries = datesWithEntries.has(calendarDate)
    dayButton.setAttribute('data-calendar-date', calendarDate)
    dayButton.classList.toggle('bt-cycle-calendar-day--other-month', calendarDate.slice(0, 7) !== shownMonthFirstDate.slice(0, 7))
    if (calendarDate === todayDate) dayButton.setAttribute('aria-current', 'date')
    // Days to come have nothing in them; a day without entries has none to show.
    dayButton.disabled = calendarDate > todayDate || (isLooking && !hasEntries)
    if (markedDays) {
      const isMarked = markedDays.markedDates.has(calendarDate)
      dayButton.setAttribute('aria-pressed', String(isMarked))
      if (isMarked) dayButton.classList.add(markedDays.isSpotting ? 'bt-cycle-calendar-day--spotting' : 'bt-cycle-calendar-day--marked')
      else if (markedDays.referenceDates.has(calendarDate)) {
        dayButton.classList.add('bt-cycle-calendar-day--reference-' + (markedDays.isSpotting ? 'period' : 'spotting'))
        labelParts.push((markedDays.isSpotting ? cycleWords.period : cycleWords.spotting).toLowerCase())
      }
    } else {
      appendPhaseMarks(dayButton, calendarDate, labelParts)
      if (hasEntries) dayButton.classList.add('bt-cycle-calendar-day--has-entries')
      if (hasEntries) labelParts.push('has entries')
      if (spottingDates.has(calendarDate)) {
        dayButton.classList.add('bt-cycle-calendar-day--spotting')
        labelParts.push(cycleWords.spotting.toLowerCase())
      }
      if (chosenDate) dayButton.setAttribute('aria-pressed', String(calendarDate === chosenDate))
    }
    appendElement(dayButton, 'span', 'bt-cycle-calendar-tile', String(Number(calendarDate.slice(8))))
    dayButton.setAttribute('aria-label', labelParts.join(', '))
    dayButton.addEventListener('click', () => eventCallbacks.onDayTapped(calendarDate))
  }

  const headerRow = appendElement(monthElement, 'div', 'bt-cycle-month-header')
  appendMonthArrow(headerRow, '‹', 'Previous month', isOnlyMonth || shownMonthFirstDate <= earliestMonthFirstDate, -1)
  appendElement(headerRow, 'span', 'bt-calendar-day-picker-month-title', formatMonthAndYear(shownMonthFirstDate))
  if (eventCallbacks.onLegendRequested) {
    const legendButton = appendElement(headerRow, 'button', 'bt-cycle-legend-button', 'Legend')
    legendButton.setAttribute('aria-expanded', 'false')
    legendButton.addEventListener('click', () => eventCallbacks.onLegendRequested(legendButton))
  }
  appendMonthArrow(headerRow, '›', 'Next month', isOnlyMonth || shownMonthFirstDate.slice(0, 7) >= latestDate.slice(0, 7), 31)
  const dayGrid = appendElement(monthElement, 'div', 'bt-cycle-calendar-grid')
  for (const oneInitial of WEEKDAY_INITIALS) appendElement(dayGrid, 'span', 'bt-calendar-day-picker-weekday', oneInitial)
  for (const calendarDate of listDatesOfWeeks(shownMonthFirstDate)) appendDay(dayGrid, calendarDate)
  return monthElement
}
