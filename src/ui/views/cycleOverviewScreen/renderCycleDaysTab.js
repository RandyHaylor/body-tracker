// Cycle tab of "My ☾ycle", organised the way other period apps do it (see
// docs/cycle-planning/overview-research.md): pick a day to see that day's
// symptoms; look back through a list of cycles. Phases are only a label about
// today. Symptoms have a date; the day and the cycles list them by date, never by
// phase (user, 2026-12-24). What tends to happen in a phase is counted from those
// dates, cycle symptoms and topics apart (user, 2026-12-27).
//
// Signature: renderCycleDaysTab(parentElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cycleEntries, cyclePhases, cycleStatus, listedItems (see
//                       listOverviewItems), hiddenItems (the same, of topics the user took
//                       out), topicNames, hiddenTopicNames, temperatureReadings,
//                       temperatureUnit, todayDate, shownDate,
//                       pickedPhaseType|null (null: the phase of the shown day),
//                       openedRoundStartDate? }
//   eventCallbacks:   { onDayShown(calendarDate), onPhasePicked(phaseType),
//                       onTopicSelectionRequested(shownPhaseType), onAddSymptomsRequested(calendarDate),
//                       onCycleChangeRequested(changedCycleFields, shownDate,
//                                              openedRoundStartDate|null) }

import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from '../../../cycles/countCalendarDaysBetweenDateStrings.js'
import { listCycleRoundsFromPhases } from '../../../cycles/listCycleRoundsFromPhases.js'
import { listFinishedCycles } from '../../../cycles/listFinishedCycles.js'
import { listFlowDatesFromCycleEntries } from '../../../cycles/listFlowDatesFromCycleEntries.js'
import { listNotPeriodSpans } from '../../../cycles/listNotPeriodSpans.js'
import { addConfirmedPeriod } from '../../../cycles/addConfirmedPeriod.js'
import { checkWhetherDateSpansTouch } from '../../../cycles/checkWhetherDateSpansTouch.js'
import { findOpenBreak } from '../../../cycles/findOpenBreak.js'
import { markFlowAsNotPartOfPeriod } from '../../../cycles/markFlowAsNotPartOfPeriod.js'
import { markPeriodAsOutlier } from '../../../cycles/markPeriodAsOutlier.js'
import { pickNextPeriodExplanationId } from '../../../cycles/pickNextPeriodExplanationId.js'
import { pickPhaseExplanationId } from '../../../cycles/pickPhaseExplanationId.js'
import { rejectPeriod } from '../../../cycles/rejectPeriod.js'
import { setPeriodDatesByUser } from '../../../cycles/setPeriodDatesByUser.js'
import { startNotHavingPeriods } from '../../../cycles/startNotHavingPeriods.js'
import { formatCalendarDateRange } from '../../formatting/formatCalendarDateRange.js'
import { formatMonthAndYear } from '../../formatting/formatMonthAndYear.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'
import { renderConfirmationOverlay } from '../../widgets/confirmationOverlay/renderConfirmationOverlay.js'
import { renderPeriodDatesEditor } from '../../widgets/periodDatesEditor/renderPeriodDatesEditor.js'
import { renderPhaseStatistics } from '../../widgets/phaseStatistics/renderPhaseStatistics.js'
import { createSourceNumbers } from '../../widgets/sourceNumbers/createSourceNumbers.js'

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const NO_CYCLE_TEXT = 'no cycle counted'
const PHASE_DISPLAY_NAMES = { menstrual: 'Menstrual', follicular: 'Follicular', luteal: 'Luteal' }

function findWeekdayIndex(calendarDate) {
  return new Date(calendarDate + 'T00:00:00Z').getUTCDay()
}

// The parts of the status line: [{ text, explanationId? }], with an explanation
// for each part that is worked out instead of logged.
function listStatusParts(cycle, cycleStatus) {
  if (cycleStatus.isNotHavingPeriods) return [{ text: 'Not having periods' }]
  if (!cycleStatus.dayOfCycle) return []
  const buildPart = (partText, isEstimated, explanationId) => (
    isEstimated ? { text: partText + ' *estimated', explanationId } : { text: partText }
  )
  const { phaseType } = cycleStatus
  const statusParts = [buildPart('Cycle day ' + cycleStatus.dayOfCycle, cycleStatus.dayIsEstimated, pickNextPeriodExplanationId(cycle))]
  if (phaseType) {
    statusParts.push(buildPart(
      PHASE_DISPLAY_NAMES[phaseType], cycleStatus.phaseIsEstimated, pickPhaseExplanationId(phaseType, cycleStatus.dayIsEstimated, cycle)
    ))
  }
  if (cycleStatus.nextPeriodEarliestDate) {
    statusParts.push({
      text: 'Next period ' + formatCalendarDateRange(cycleStatus.nextPeriodEarliestDate, cycleStatus.nextPeriodLatestDate),
      explanationId: pickNextPeriodExplanationId(cycle)
    })
  }
  return statusParts
}

export function renderCycleDaysTab(parentElement, applicationState, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const { cycle, cycleEntries, cyclePhases, cycleStatus, listedItems, hiddenItems, topicNames, hiddenTopicNames, todayDate } = applicationState
  const periods = cycle.periods || []
  const removedPredictions = cycle.removedPredictions || []
  const cycleRounds = listCycleRoundsFromPhases(cyclePhases, periods)
  let { shownDate, pickedPhaseType } = applicationState
  let weekFirstDate = addCalendarDaysToDateString(shownDate, -findWeekdayIndex(shownDate))
  // While one cycle's list is open: { titleText, firstDate|null, lastDate,
  // cycleRound (null: the time before the first period),
  // upcomingPeriod? (the next predicted period, not started yet) }.
  let openedRound = null
  // While period dates are being set: { period (null: adding one) }.
  let openedDatesEditor = null
  let appendSourceNumber = null

  const tabElement = ownerDocument.createElement('div')
  tabElement.className = 'bt-cycle-overview-days-tab'
  parentElement.appendChild(tabElement)

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  function appendStatus() {
    const statusParts = listStatusParts(cycle, cycleStatus)
    if (statusParts.length === 0) return
    const statusElement = appendElement(tabElement, 'p', 'bt-cycle-overview-status')
    statusParts.forEach(({ text, explanationId }, partIndex) => {
      statusElement.append((partIndex > 0 ? ' · ' : '') + text)
      if (explanationId) appendSourceNumber(statusElement, explanationId)
    })
  }

  function listItemsBetween(firstDate, lastDate, itemsToSearch = listedItems) {
    return itemsToSearch.filter(
      (oneItem) => oneItem.lastDate >= (firstDate || '') && oneItem.firstDate <= lastDate
    )
  }

  // Never says that nothing was logged when it is only not shown.
  function describeNothing(firstDate, lastDate, placeText) {
    return 'Nothing logged ' + placeText + (listItemsBetween(firstDate, lastDate, hiddenItems).length > 0 ? ' from the topics shown.' : '.')
  }

  function readShownPhaseType() {
    if (pickedPhaseType) return pickedPhaseType
    const phaseOfDay = cyclePhases.find((onePhase) => onePhase.startDate <= shownDate && (!onePhase.endDate || onePhase.endDate >= shownDate))
    return phaseOfDay && PHASE_DISPLAY_NAMES[phaseOfDay.type] ? phaseOfDay.type : 'menstrual'
  }

  function appendTopicsButton(containerElement) {
    if (topicNames.length === 0) return
    const shownCount = topicNames.filter((oneName) => !hiddenTopicNames.includes(oneName)).length
    const topicsButton = appendElement(containerElement, 'button', 'bt-cycle-overview-topics-button',
      (shownCount === topicNames.length ? 'All topics' : shownCount + ' of ' + topicNames.length + ' topics') + ' ▾')
    topicsButton.setAttribute('data-choose-topics', '')
    topicsButton.setAttribute('aria-haspopup', 'dialog')
    topicsButton.addEventListener('click', () => eventCallbacks.onTopicSelectionRequested(readShownPhaseType()))
  }

  function appendItems(containerElement, itemsToShow, emptyText, findReturnDate) {
    if (itemsToShow.length === 0) appendElement(containerElement, 'p', 'bt-cycle-overview-note', emptyText)
    for (const oneItem of itemsToShow) {
      const itemButton = appendElement(containerElement, 'button', 'bt-cycle-overview-item')
      appendElement(itemButton, 'span', 'bt-cycle-overview-item-title', oneItem.titleText)
      appendElement(itemButton, 'span', 'bt-cycle-overview-item-time', oneItem.timeText)
      appendElement(itemButton, 'span', 'bt-cycle-overview-item-chevron', '›')
      itemButton.addEventListener('click', () => oneItem.openItem(findReturnDate(oneItem)))
    }
  }

  function appendWeekArrow(headerRow, arrowText, accessibleLabel, dayShift, isDisabled) {
    const arrowButton = appendElement(headerRow, 'button', 'bt-calendar-day-picker-month-arrow', arrowText)
    arrowButton.setAttribute('aria-label', accessibleLabel)
    arrowButton.disabled = isDisabled
    arrowButton.addEventListener('click', function showOtherWeek() {
      weekFirstDate = addCalendarDaysToDateString(weekFirstDate, dayShift)
      rerenderTab()
    })
  }

  function appendWeekStrip() {
    const stripCard = appendElement(tabElement, 'div', 'bt-cycle-overview-card')
    const headerRow = appendElement(stripCard, 'div', 'bt-calendar-day-picker-header')
    appendWeekArrow(headerRow, '‹', 'Previous week', -7, false)
    appendElement(headerRow, 'span', 'bt-calendar-day-picker-month-title', formatMonthAndYear(addCalendarDaysToDateString(weekFirstDate, 3)))
    appendWeekArrow(headerRow, '›', 'Next week', 7, addCalendarDaysToDateString(weekFirstDate, 7) > todayDate)

    const stripRow = appendElement(stripCard, 'div', 'bt-cycle-overview-strip')
    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
      const calendarDate = addCalendarDaysToDateString(weekFirstDate, dayIndex)
      const dayButton = appendElement(stripRow, 'button', 'bt-cycle-overview-strip-day')
      dayButton.setAttribute('data-strip-date', calendarDate)
      dayButton.setAttribute('aria-label', WEEKDAY_NAMES[dayIndex] + ', ' + formatShortCalendarDate(calendarDate))
      dayButton.setAttribute('aria-pressed', String(calendarDate === shownDate))
      if (calendarDate === todayDate) dayButton.setAttribute('aria-current', 'date')
      dayButton.disabled = calendarDate > todayDate
      appendElement(dayButton, 'span', 'bt-cycle-overview-strip-weekday', WEEKDAY_NAMES[dayIndex][0])
      appendElement(dayButton, 'span', 'bt-cycle-overview-strip-number', String(Number(calendarDate.slice(8))))
      if (listItemsBetween(calendarDate, calendarDate).length > 0) {
        appendElement(dayButton, 'span', 'bt-cycle-overview-strip-dot')
      }
      dayButton.addEventListener('click', function showDay() {
        shownDate = calendarDate
        pickedPhaseType = null
        eventCallbacks.onDayShown(calendarDate)
        rerenderTab()
      })
    }
  }

  function appendShownDay() {
    const dayCard = appendElement(tabElement, 'div', 'bt-cycle-overview-card')
    const titleRow = appendElement(dayCard, 'div', 'bt-cycle-overview-title-row')
    appendElement(titleRow, 'h3', 'bt-cycle-overview-day-title',
      (shownDate === todayDate ? 'Today' : WEEKDAY_NAMES[findWeekdayIndex(shownDate)]) + ', ' + formatShortCalendarDate(shownDate))
    appendTopicsButton(titleRow)
    appendItems(dayCard, listItemsBetween(shownDate, shownDate), describeNothing(shownDate, shownDate, 'on this day'), () => shownDate)
    appendElement(dayCard, 'button', 'bt-cycle-overview-add-button', '+ Add symptoms')
      .addEventListener('click', () => eventCallbacks.onAddSymptomsRequested(shownDate))
  }

  function appendPhaseStatistics() {
    renderPhaseStatistics(tabElement, {
      ...applicationState, titleText: 'By phase', shownPhaseType: readShownPhaseType(), showsTopics: topicNames.length > 0,
      emptyTopicsText: topicNames.every((oneName) => hiddenTopicNames.includes(oneName)) ? 'No topics are chosen.' : undefined
    }, {
      onPhaseShown(phaseType) {
        pickedPhaseType = phaseType
        eventCallbacks.onPhasePicked(phaseType)
      },
      appendSourceNumber,
      appendTopicsButton
    })
  }

  function describeRound(cycleRound) {
    if (cycleRound.endDate === null && cycleRound.isInterrupted) {
      return {
        titleText: 'Since ' + formatShortCalendarDate(cycleRound.startDate), firstDate: cycleRound.startDate, lastDate: todayDate, cycleRound,
        detailText: NO_CYCLE_TEXT, isBreak: true
      }
    }
    if (cycleRound.endDate === null) {
      const dayOfRound = countCalendarDaysBetweenDateStrings(cycleRound.startDate, todayDate) + 1
      return {
        titleText: 'Current cycle', firstDate: cycleRound.startDate, lastDate: todayDate, cycleRound,
        detailText: 'Since ' + formatShortCalendarDate(cycleRound.startDate) + ' · day ' + dayOfRound + (cycleRound.isPredicted ? ' · estimated' : '')
      }
    }
    let remarkText = ''
    const isBreak = listFinishedCycles(periods, cycle).some((oneCycle) => oneCycle.startDate === cycleRound.startDate && oneCycle.isBreak)
    const breakInside = (cycle.breaks || []).find(
      (oneBreak) => !oneBreak.isMissedPeriod && oneBreak.startDate > cycleRound.startDate && oneBreak.startDate <= cycleRound.endDate
    )
    if (breakInside) remarkText = ' · not having periods from ' + formatShortCalendarDate(breakInside.startDate)
    else if (cycleRound.isLeftOut) remarkText = ' · left out'
    else if (cycleRound.isPredicted) remarkText = ' · estimated'
    return {
      titleText: formatShortCalendarDate(cycleRound.startDate) + ' – ' + formatShortCalendarDate(cycleRound.endDate),
      firstDate: cycleRound.startDate, lastDate: cycleRound.endDate, cycleRound,
      detailText: (isBreak ? NO_CYCLE_TEXT : cycleRound.lengthDays + ' days') + remarkText, isBreak
    }
  }

  function appendRoundRow(roundsCard, describedRound) {
    const roundButton = appendElement(roundsCard, 'button', 'bt-cycle-overview-item bt-cycle-overview-round')
    appendElement(roundButton, 'span', 'bt-cycle-overview-item-title', describedRound.titleText)
    appendElement(roundButton, 'span', 'bt-cycle-overview-item-time', describedRound.detailText)
    appendElement(roundButton, 'span', 'bt-cycle-overview-item-chevron', '›')
    roundButton.addEventListener('click', function openRound() {
      openedRound = describedRound
      rerenderTab()
    })
  }

  // A predicted period may not be stored; its dates then come from the phases.
  function findPeriodOfRound(cycleRound) {
    const knownPeriod = periods.find((onePeriod) => onePeriod.startDate === cycleRound.startDate)
    if (knownPeriod) return { period: knownPeriod, isPredicted: Boolean(knownPeriod.isPredicted) }
    const predictedPhase = cyclePhases.find((onePhase) => onePhase.cycleStartIsPredicted
      && onePhase.type === 'menstrual' && onePhase.startDate === cycleRound.startDate)
    return predictedPhase
      ? { period: { startDate: predictedPhase.startDate, endDate: predictedPhase.endDate }, isPredicted: true }
      : null
  }

  function appendRemovedPredictionNotes(roundsCard) {
    for (const oneDate of removedPredictions) {
      const noteRow = appendElement(roundsCard, 'div', 'bt-cycle-overview-note-row')
      appendElement(noteRow, 'span', 'bt-cycle-overview-note', 'The period estimated for ' + formatShortCalendarDate(oneDate) + ' is removed.')
      appendElement(noteRow, 'button', 'bt-cycle-overview-text-button', 'Undo').addEventListener('click', () => {
        eventCallbacks.onCycleChangeRequested(
          { removedPredictions: removedPredictions.filter((otherDate) => otherDate !== oneDate) }, shownDate, null
        )
      })
    }
  }

  function appendNotPeriodNotes(roundsCard) {
    for (const oneBleeding of listNotPeriodSpans(cycleEntries, cycle.id)) {
      const noteRow = appendElement(roundsCard, 'div', 'bt-cycle-overview-note-row')
      appendElement(noteRow, 'span', 'bt-cycle-overview-note',
        'Bleeding on ' + formatShortCalendarDate(oneBleeding.startDate) + ' is not counted as a period.')
      appendElement(noteRow, 'button', 'bt-cycle-overview-text-button', 'Undo').addEventListener('click', () => {
        const daysAreTaken = periods.some((onePeriod) => checkWhetherDateSpansTouch(onePeriod, oneBleeding))
        const foundPeriod = { ...oneBleeding, startIsSetByUser: false, endIsSetByUser: false }
        eventCallbacks.onCycleChangeRequested({
          ...(daysAreTaken ? { periods, breaks: cycle.breaks || [] } : addConfirmedPeriod(cycle, foundPeriod)),
          cycleEntries: markFlowAsNotPartOfPeriod(cycleEntries, cycle.id, oneBleeding, false)
        }, shownDate, null)
      })
    }
  }

  function appendOpenBreakNote(roundsCard) {
    const openBreak = findOpenBreak(cycle)
    if (!openBreak) return
    const noteRow = appendElement(roundsCard, 'div', 'bt-cycle-overview-note-row')
    appendElement(noteRow, 'span', 'bt-cycle-overview-note',
      'Not having periods ' + (openBreak.startDate > todayDate ? 'from ' : 'since ') + formatShortCalendarDate(openBreak.startDate) + '.')
    appendElement(noteRow, 'button', 'bt-cycle-overview-text-button', 'Undo').addEventListener('click', () => {
      eventCallbacks.onCycleChangeRequested({ breaks: cycle.breaks.filter((oneBreak) => oneBreak !== openBreak) }, shownDate, null)
    })
  }

  function appendUpcomingPeriod(roundsCard) {
    const upcomingPhase = cyclePhases.find(
      (onePhase) => onePhase.type === 'menstrual' && onePhase.state === 'future' && onePhase.cycleStartIsPredicted
    )
    if (!upcomingPhase) return
    // The same range as in the status line.
    const datesText = 'starts ' + (cycleStatus.nextPeriodEarliestDate
      ? formatCalendarDateRange(cycleStatus.nextPeriodEarliestDate, cycleStatus.nextPeriodLatestDate)
      : formatShortCalendarDate(upcomingPhase.startDate))
    appendRoundRow(roundsCard, {
      titleText: 'Next period', detailText: datesText + ' · estimated', cycleRound: null, upcomingPeriod: upcomingPhase
    })
  }

  function appendNotHavingPeriodsButton(correctionRow, predictedStartDate) {
    appendElement(correctionRow, 'button', 'bt-cycle-symptom-entry-small-button', 'Not having periods')
      .addEventListener('click', () => eventCallbacks.onCycleChangeRequested(startNotHavingPeriods(cycle, predictedStartDate), shownDate, null))
  }

  function appendRounds() {
    const roundsCard = appendElement(tabElement, 'div', 'bt-cycle-overview-card')
    appendElement(roundsCard, 'h3', 'bt-cycle-overview-panel-label', 'Cycles')
    if (cycleRounds.length === 0) {
      appendElement(roundsCard, 'p', 'bt-cycle-overview-note', 'Your cycles show here once a period is known.')
    } else {
      appendUpcomingPeriod(roundsCard)
      for (const oneRound of cycleRounds) appendRoundRow(roundsCard, describeRound(oneRound))
      const firstStartDate = cycleRounds[cycleRounds.length - 1].startDate
      const dayBeforeFirstStart = addCalendarDaysToDateString(firstStartDate, -1)
      if (listItemsBetween(null, dayBeforeFirstStart).length > 0) {
        appendRoundRow(roundsCard, {
          titleText: 'Before ' + formatShortCalendarDate(firstStartDate), detailText: '',
          firstDate: null, lastDate: dayBeforeFirstStart, cycleRound: null
        })
      }
    }
    appendOpenBreakNote(roundsCard)
    appendNotPeriodNotes(roundsCard)
    appendRemovedPredictionNotes(roundsCard)
    appendElement(roundsCard, 'button', 'bt-cycle-overview-text-button', '+ Add a period').addEventListener('click', () => openDatesEditor(null))
  }

  function openDatesEditor(period) {
    openedDatesEditor = { period }
    rerenderTab()
  }

  function appendDatesEditor() {
    const editorCard = appendElement(tabElement, 'div', 'bt-cycle-overview-card')
    const editedPeriod = openedDatesEditor.period
    renderPeriodDatesEditor(editorCard, {
      editedPeriod, otherPeriods: periods.filter((onePeriod) => onePeriod !== editedPeriod), todayDate
    }, {
      onSaveRequested(chosenDates) {
        eventCallbacks.onCycleChangeRequested(
          setPeriodDatesByUser(cycle, editedPeriod && editedPeriod.startDate, chosenDates, cycleEntries),
          shownDate, chosenDates.startDate
        )
      },
      onCancelled() {
        openedDatesEditor = null
        rerenderTab()
      }
    })
  }

  // Corrections change how the cycle is worked out, never the symptoms.
  function appendCorrections(roundCard, { cycleRound, isBreak }) {
    const { startDate, endDate, isLeftOut, isPredicted } = cycleRound
    const foundPeriod = findPeriodOfRound(cycleRound)
    if (isLeftOut) {
      appendElement(roundCard, 'p', 'bt-cycle-overview-note', 'Left out of averages and estimates.')
    }
    const correctionRow = appendElement(roundCard, 'div', 'bt-cycle-overview-correction-row')
    // Breaks, and cycles with a prediction in them, never count in the averages.
    if (endDate !== null && (isLeftOut || (!isPredicted && !isBreak))) {
      appendElement(correctionRow, 'button', 'bt-cycle-symptom-entry-small-button', isLeftOut ? 'Count it again' : 'Leave out of averages')
        .addEventListener('click', function changeLeftOut() {
          // The mark is on the period after it: the cycle led up to that one.
          const changedPeriods = markPeriodAsOutlier(periods, addCalendarDaysToDateString(endDate, 1), !isLeftOut)
          eventCallbacks.onCycleChangeRequested({ periods: changedPeriods }, shownDate, startDate)
        })
    }
    if (!foundPeriod) return
    const periodOfRound = foundPeriod.period
    appendElement(correctionRow, 'button', 'bt-cycle-symptom-entry-small-button', 'Change period dates')
      .addEventListener('click', () => openDatesEditor(periodOfRound))
    if (foundPeriod.isPredicted) {
      appendElement(correctionRow, 'button', 'bt-cycle-symptom-entry-small-button', 'Remove this estimate')
        .addEventListener('click', () => eventCallbacks.onCycleChangeRequested(periods.includes(periodOfRound)
          ? { periods: periods.filter((onePeriod) => onePeriod !== periodOfRound) }
          : { removedPredictions: removedPredictions.concat([startDate]).sort() }, shownDate, null))
      appendNotHavingPeriodsButton(correctionRow, startDate)
      return
    }
    const hasFlow = listFlowDatesFromCycleEntries(cycleEntries, cycle.id)
      .some((oneDate) => oneDate >= periodOfRound.startDate && oneDate <= periodOfRound.endDate)
    appendElement(correctionRow, 'button', 'bt-cycle-symptom-entry-small-button', 'This wasn’t a period')
      .addEventListener('click', function askBeforeMarking() {
        const removeOverlay = renderConfirmationOverlay(tabElement, {
          message: hasFlow
            ? 'Don’t count the bleeding on ' + formatShortCalendarDate(startDate) + ' as a period? What you logged stays as it is. You can undo this.'
            : 'Remove the period on ' + formatShortCalendarDate(startDate) + '? No flow is logged for it.',
          positive: true
        }, {
          onConfirmed() {
            removeOverlay()
            eventCallbacks.onCycleChangeRequested(rejectPeriod(cycle, periodOfRound, cycleEntries), shownDate, null)
          },
          onCancelled() { removeOverlay() }
        })
      })
  }

  function appendOpenedRound() {
    const roundCard = appendElement(tabElement, 'div', 'bt-cycle-overview-card')
    appendElement(roundCard, 'button', 'bt-cycle-overview-text-button', '‹ All cycles')
      .addEventListener('click', function closeRound() {
        openedRound = null
        rerenderTab()
      })
    appendElement(roundCard, 'h3', 'bt-cycle-overview-day-title', openedRound.titleText)
    if (openedRound.upcomingPeriod) {
      appendSourceNumber(
        appendElement(roundCard, 'p', 'bt-cycle-overview-note', openedRound.detailText), pickNextPeriodExplanationId(cycle)
      )
      appendNotHavingPeriodsButton(
        appendElement(roundCard, 'div', 'bt-cycle-overview-correction-row'), openedRound.upcomingPeriod.startDate
      )
      return
    }
    const foundPeriod = openedRound.cycleRound && findPeriodOfRound(openedRound.cycleRound)
    if (foundPeriod) {
      const { period, isPredicted } = foundPeriod
      const periodElement = appendElement(roundCard, 'p', 'bt-cycle-overview-note',
        'Period ' + formatCalendarDateRange(period.startDate, period.endDate) + (isPredicted ? ' · estimated' : ''))
      if (isPredicted) appendSourceNumber(periodElement, pickNextPeriodExplanationId(cycle))
    }
    appendItems(roundCard, listItemsBetween(openedRound.firstDate, openedRound.lastDate),
      describeNothing(openedRound.firstDate, openedRound.lastDate, 'in these dates'),
      (oneItem) => oneItem.firstDate)
    if (openedRound.cycleRound) appendCorrections(roundCard, openedRound)
  }

  function rerenderTab() {
    tabElement.replaceChildren()
    appendSourceNumber = createSourceNumbers(tabElement)
    if (openedDatesEditor) {
      appendDatesEditor()
      return
    }
    if (openedRound) {
      appendOpenedRound()
      return
    }
    appendStatus()
    appendWeekStrip()
    appendShownDay()
    appendPhaseStatistics()
    appendRounds()
  }

  const roundToReopen = cycleRounds.find((oneRound) => oneRound.startDate === applicationState.openedRoundStartDate)
  if (roundToReopen) openedRound = describeRound(roundToReopen)
  rerenderTab()
}
