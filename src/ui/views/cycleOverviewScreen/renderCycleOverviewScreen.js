// The cycle: a calendar to look at and to enter things in, averages, and all entries
// (user, 2026-12-29). Everything is entered on the calendar:
//   - Period days and spotting days are marked in it (see renderDayMarking).
//   - A symptom is logged in a panel below it, for the day that is chosen in it.
// Settings and Reports are in the same menu, and open their own screens.
//
// Signature: renderCycleOverviewScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cyclePhases (see listCyclePhases), cycleStatus, cycleEntries,
//                       userEntries, userTopics?, todayDate, deviceSpecificSettings?,
//                       shownViewName? ('Calendar' unless 'Overview' or 'Entries'),
//                       shownDate?: scrolled to in Entries, shownPhaseType?, scrollPosition?,
//                       shownMonthFirstDate?, menuWasJustClosed? }
//   The user chooses which topics are included. The cycle keeps the ones taken
//   out (hiddenOverviewTopicIds), so a new topic shows by itself.
//   eventCallbacks:   { onDaysMarked({ periods, spottingDates }, shownPlace),
//                       onSymptomSaved(pickedSymptom (see saveCycleSymptom), shownPlace),
//                       onCycleEntryRemoved(cycleEntry, shownPlace), onTopicEntryRemoved(userEntry, shownPlace),
//                       onTopicPicked(topicId), onGeneralEntryRequested(userEntry, calendarDate),
//                       onNotHavingPeriodsRequested(cycleEntry|null, calendarDate),
//                       onHiddenTopicsChangeRequested(hiddenTopicIds, shownPlace),
//                       onSettingsRequested(), onReportsRequested(), onBackRequested(),
//                       onAppMenuRequested(shownPlace) }
//   shownPlace: { shownViewName, shownDate?, shownPhaseType?, scrollPosition?, shownMonthFirstDate? }, to come back to

import notHavingPeriods from '../../../policy/notHavingPeriods.json' with { type: 'json' }
import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { listDatesOfPeriods } from '../../../cycles/listDatesOfPeriods.js'
import { listEstimatedPeriodStarts } from '../../../cycles/listEstimatedPeriodStarts.js'
import { listLikelyOvulationDays } from '../../../cycles/listLikelyOvulationDays.js'
import { listSpottingDates } from '../../../cycles/listSpottingDates.js'
import { readCycleWords } from '../../../cycles/readCycleWords.js'
import { showCycleColors } from '../../../cycles/showCycleColors.js'
import { togglePeriodDay } from '../../../cycles/togglePeriodDay.js'
import { listTemperatureReadings } from '../../../temperature/listTemperatureReadings.js'
import { readTemperatureUnit } from '../../../temperature/readTemperatureUnit.js'
import { listTopicsWithEntries } from '../../../topics/listTopicsWithEntries.js'
import { renderConfirmationOverlay } from '../../widgets/confirmationOverlay/renderConfirmationOverlay.js'
import { renderPhaseStatistics } from '../../widgets/phaseStatistics/renderPhaseStatistics.js'
import { createSourceNumbers } from '../../widgets/sourceNumbers/createSourceNumbers.js'
import { renderTopicSelection } from '../../widgets/topicSelection/renderTopicSelection.js'
import { listOverviewItems } from './listOverviewItems.js'
import { readEarliestEntryMonth } from './readEarliestEntryMonth.js'
import { renderCycleEntriesView } from './renderCycleEntriesView.js'
import { renderCycleLegend } from './renderCycleLegend.js'
import { renderCycleLegendPanel } from './renderCycleLegendPanel.js'
import { renderCycleMonth } from './renderCycleMonth.js'
import { renderCycleNavigation } from './renderCycleNavigation.js'
import { renderDayMarking } from './renderDayMarking.js'
import { renderSymptomChoice } from './renderSymptomChoice.js'
import { renderSymptomEntryPanel } from './renderSymptomEntryPanel.js'

const ESTIMATES_NOTE_TEXT = '* Estimates based on your averages and published research.'

export function renderCycleOverviewScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const { cycle, cyclePhases, cycleStatus, cycleEntries, userEntries, userTopics = [], todayDate } = applicationState
  const cycleWords = readCycleWords(cycle)
  const periods = cycle.periods || []
  const spottingDates = listSpottingDates(cycleEntries, cycle.id)
  const temperatureUnit = readTemperatureUnit(applicationState.deviceSpecificSettings)
  const topics = listTopicsWithEntries(userTopics, userEntries)
  const hiddenTopicIds = cycle.hiddenOverviewTopicIds || []
  const shownEntries = userEntries.filter((oneEntry) => !hiddenTopicIds.includes(oneEntry.topicId))
  const itemCallbacks = {
    onReadingRequested: openCycleEntry, onGeneralEntryRequested: (userEntry, calendarDate) => eventCallbacks.onGeneralEntryRequested(userEntry, calendarDate)
  }
  const listItems = (entriesOfTopics) => listOverviewItems(cycle, cycleEntries, entriesOfTopics, temperatureUnit, itemCallbacks)
  const allItems = listItems(userEntries)

  let shownViewName = applicationState.shownViewName || 'Calendar'
  let shownPhaseType = applicationState.shownPhaseType || 'all'
  let shownMonthFirstDate = applicationState.shownMonthFirstDate || todayDate.slice(0, 7) + '-01'
  let menuWasJustClosed = Boolean(applicationState.menuWasJustClosed)
  let removeQuestion = null
  let cleanupCallbacks = []

  rootElement.classList.add('bt-cycle-overview-shell')
  showCycleColors(rootElement, cycle)

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }
  function clearScreen() {
    for (const cleanupPart of cleanupCallbacks) cleanupPart()
    cleanupCallbacks = []
    closeQuestion()
    rootElement.classList.remove('bt-cycle-overview-shell--calendar')
    rootElement.replaceChildren()
  }
  function closeQuestion() {
    if (removeQuestion) removeQuestion()
    removeQuestion = null
  }
  function askThenContinue(messageText, isPositive, continueAfterYes) {
    closeQuestion()
    removeQuestion = renderConfirmationOverlay(rootElement, { message: messageText, positive: isPositive }, {
      onConfirmed() {
        closeQuestion()
        continueAfterYes()
      },
      onCancelled: closeQuestion
    })
  }

  // --- The parts of every view

  function appendContent(className = '') {
    return appendElement(rootElement, 'div', 'bt-cycle-overview-content bt-scrolling-content' + className)
  }
  function appendFooter() {
    return appendElement(rootElement, 'div', 'bt-cycle-overview-footer bt-fixed-bottom-action-bar')
  }
  function appendTodayAndNavigation(footerElement) {
    const { cleanupNavigation } = renderCycleNavigation(footerElement, { cycleStatus, todayDate, cycleWords, shownViewName, leaveText: 'Home', menuWasJustClosed }, {
      onViewPicked(viewName) {
        if (viewName === 'Reports') eventCallbacks.onReportsRequested()
        else if (viewName === 'Settings') eventCallbacks.onSettingsRequested()
        else showView(viewName)
      },
      onBackRequested: () => eventCallbacks.onBackRequested(),
      onAppMenuRequested() {
        const scrollingElement = rootElement.querySelector('.bt-cycle-overview-content')
        eventCallbacks.onAppMenuRequested({ shownViewName, shownPhaseType, shownMonthFirstDate, scrollPosition: scrollingElement.scrollTop })
      }
    })
    menuWasJustClosed = false
    cleanupCallbacks.push(cleanupNavigation)
  }
  function showView(viewName, shownDate = null) {
    shownViewName = viewName
    clearScreen()
    if (viewName === 'Overview') showAverages()
    else if (viewName === 'Entries') showEntries(shownDate)
    else showCalendar()
  }
  function renderMonth(parentElement, monthState, onDayTapped, rerender, onLegendRequested) {
    return renderCycleMonth(parentElement, {
      cycle, cyclePhases, todayDate, shownMonthFirstDate, earliestMonthFirstDate: readEarliestEntryMonth(todayDate), datesWithEntries, spottingDates: new Set(spottingDates), cycleWords, ...monthState
    }, {
      onDayTapped,
      onLegendRequested,
      onMonthShown(monthFirstDate) {
        shownMonthFirstDate = monthFirstDate
        rerender()
      }
    })
  }

  // --- Calendar

  const datesWithEntries = new Set(listDatesOfPeriods(periods).concat(
    spottingDates, listDatesOfPeriods(allItems.map(({ firstDate, lastDate }) => ({ startDate: firstDate, endDate: lastDate })))
  ).filter((oneDate) => oneDate <= todayDate))

  // In landscape the calendar is at the left and the rest at the right, and the legend is
  // behind a button (user, 2027-01-01): see "Landscape" in cycleOverviewScreen.css.
  function showCalendar() {
    rootElement.classList.add('bt-cycle-overview-shell--calendar')
    const legendState = {
      cycle, cycleWords,
      hasEstimates: cyclePhases.some(({ type, startIsEstimated }) => type === 'follicular' || type === 'luteal' || (type === 'menstrual' && startIsEstimated)),
      hasEstimatedStarts: listEstimatedPeriodStarts(cyclePhases, cycle, todayDate).length > 0,
      hasOvulation: listLikelyOvulationDays(cyclePhases, cycle).length > 0
    }
    let removeLegendPanel = null
    function closeLegend(legendButton) {
      if (removeLegendPanel) removeLegendPanel()
      removeLegendPanel = null
      if (legendButton) legendButton.setAttribute('aria-expanded', 'false')
    }
    function toggleLegend(legendButton) {
      if (removeLegendPanel) {
        closeLegend(legendButton)
        return
      }
      legendButton.setAttribute('aria-expanded', 'true')
      removeLegendPanel = renderCycleLegendPanel(rootElement, legendState, { onClosed: () => closeLegend(legendButton) })
    }
    cleanupCallbacks.push(() => closeLegend(null))
    const contentElement = appendContent()
    const cardElement = appendElement(contentElement, 'div', 'bt-cycle-calendar')
    function rerenderCard() {
      cardElement.replaceChildren()
      const knownDates = [...datesWithEntries].concat(cyclePhases.map((onePhase) => onePhase.startDate)).sort()
      renderMonth(cardElement, { earliestMonthFirstDate: (knownDates[0] || todayDate).slice(0, 7) + '-01' }, (calendarDate) => showView('Entries', calendarDate), rerenderCard, toggleLegend)
      renderCycleLegend(cardElement, legendState)
    }
    rerenderCard()

    const footerElement = appendFooter()
    const addRow = appendElement(footerElement, 'div', 'bt-cycle-add-row')
    function appendAddButton(buttonText, modifierName, handleTap) {
      appendElement(addRow, 'button', 'bt-cycle-add-button bt-cycle-add-button--' + modifierName, buttonText).addEventListener('click', handleTap)
    }
    appendAddButton(cycleWords.spotting + ' days', 'spotting', () => showDayMarking(true))
    appendAddButton(cycleWords.period + ' days', 'period', () => showDayMarking(false))
    appendAddButton('Log ' + cycleWords.flow, 'flow', () => showSymptomEntry({ itemName: 'flow' }))
    appendAddButton('•••', 'more', showSymptomChoice)
    addRow.lastChild.setAttribute('aria-label', 'Log something else')
    appendTodayAndNavigation(footerElement)
    if (legendState.hasEstimates) createSourceNumbers(rootElement)(appendElement(footerElement, 'p', 'bt-cycle-overview-note bt-cycle-overview-side-note', ESTIMATES_NOTE_TEXT), 'calendarEstimates')
  }

  function showDayMarking(isSpotting) {
    clearScreen()
    const dayWord = (isSpotting ? cycleWords.spotting : cycleWords.period)
    const contentElement = appendContent()
    const dayMarking = renderDayMarking(contentElement, { cycle, periods, spottingDates, isSpotting, todayDate, shownMonthFirstDate, cycleWords, screenElement: rootElement })
    cleanupCallbacks.push(dayMarking.cleanupDayMarking)
    const panelElement = appendElement(contentElement, 'section', 'bt-cycle-entry-panel')
    appendElement(panelElement, 'h3', 'bt-cycle-entry-panel-title', dayWord + ' days')
    appendElement(panelElement, 'p', 'bt-cycle-entry-panel-question', isSpotting
      ? 'Tap any day in the calendar to make it a ' + dayWord.toLowerCase() + ' day, or to undo it.'
      : 'Tap the last day: all days from the start up to it are filled in. Tap a ' + dayWord.toLowerCase() + ' day to remove it and the days after it.')
    const saveDays = () => eventCallbacks.onDaysMarked(dayMarking.readDays(), { shownViewName: 'Calendar' })

    const footerElement = appendFooter()
    const todayButton = appendElement(footerElement, 'button', 'bt-cycle-add-today-button')
    appendElement(todayButton, 'span', '', (dayMarking.checkWhetherIsMarked(todayDate) ? 'Remove' : 'Add') + ' today')
    appendElement(todayButton, 'small', '', 'and close')
    todayButton.addEventListener('click', () => dayMarking.tapDay(todayDate, saveDays))
    appendCancelAndSave(footerElement, {
      questionText: 'Discard changes to ' + dayWord.toLowerCase() + ' days?', checkWhetherIsChanged: dayMarking.checkWhetherIsChanged, handleSave: saveDays
    })
  }

  function appendCancelAndSave(footerElement, { questionText, checkWhetherIsChanged, handleSave, returnToView = 'Calendar' }) {
    const actionRow = appendElement(footerElement, 'div', 'bt-cycle-overview-action-row')
    appendElement(actionRow, 'button', 'bt-themed-back-button', 'Cancel').addEventListener('click', function cancelEntry() {
      if (checkWhetherIsChanged()) askThenContinue(questionText, false, () => showView(returnToView))
      else showView(returnToView)
    })
    if (!handleSave) return null
    const saveButton = appendElement(actionRow, 'button', 'bt-cycle-symptom-entry-save-button', 'Save')
    saveButton.addEventListener('click', handleSave)
    return saveButton
  }

  function showSymptomEntry({ itemName, editedEntry = null }) {
    clearScreen()
    let chosenDate = editedEntry ? convertIsoTimestampToLocalCalendarDateString(editedEntry.when) : todayDate
    shownMonthFirstDate = chosenDate.slice(0, 7) + '-01'
    const returnToView = editedEntry ? 'Entries' : 'Calendar'
    const contentElement = appendContent()
    const cardElement = appendElement(contentElement, 'div', 'bt-cycle-calendar')
    const footerElement = appendFooter()
    const levelsSave = itemName === 'flow' && !editedEntry
    let saveButton = null
    const isPeriodDay = (calendarDate) => periods.some(({ startDate, endDate }) => startDate <= calendarDate && calendarDate <= endDate)
    const entryPanel = renderSymptomEntryPanel(contentElement, {
      itemName, editedEntry, chosenDate, todayDate, isPeriodDay: isPeriodDay(chosenDate), cycleWords, screenElement: rootElement,
      ...(levelsSave ? { savingLevelsParentElement: footerElement } : {})
    }, {
      onChanged() { if (saveButton) saveButton.disabled = entryPanel.readSymptom() === null },
      onDateChanged(calendarDate) {
        chosenDate = calendarDate
        shownMonthFirstDate = chosenDate.slice(0, 7) + '-01'
        rerenderCard()
      },
      onSubmitted: saveSymptom
    })
    cleanupCallbacks.push(entryPanel.cleanupPanel)
    function rerenderCard() {
      cardElement.replaceChildren()
      renderMonth(cardElement, { chosenDate }, function chooseDay(calendarDate) {
        chosenDate = calendarDate
        entryPanel.showDate(calendarDate)
        rerenderCard()
      }, rerenderCard)
    }
    rerenderCard()

    function saveSymptom() {
      entryPanel.settleTime()
      const pickedSymptom = entryPanel.readSymptom()
      if (!pickedSymptom) return
      const symptomDate = convertIsoTimestampToLocalCalendarDateString(pickedSymptom.when)
      const continueSaving = () => eventCallbacks.onSymptomSaved(
        { ...pickedSymptom, ...(editedEntry ? { editedEntryId: editedEntry.id } : {}) }, editedEntry ? { shownViewName: 'Entries', shownDate: symptomDate } : { shownViewName: 'Calendar' }
      )
      const newPeriods = pickedSymptom.isPeriodRelated && !isPeriodDay(symptomDate) ? togglePeriodDay(periods, symptomDate) : []
      const convertsSpotting = spottingDates.some((oneDate) => newPeriods.some(({ startDate, endDate }) => startDate <= oneDate && oneDate <= endDate))
      if (convertsSpotting) askThenContinue('Convert from ' + cycleWords.spotting.toLowerCase() + ' to ' + cycleWords.period.toLowerCase() + ' day?', true, continueSaving)
      else continueSaving()
    }
    saveButton = appendCancelAndSave(footerElement, {
      questionText: 'Discard this entry?', checkWhetherIsChanged: entryPanel.checkWhetherIsChanged, returnToView,
      handleSave: levelsSave ? null : saveSymptom
    })
    if (saveButton) saveButton.disabled = entryPanel.readSymptom() === null
  }

  function showSymptomChoice() {
    clearScreen()
    const contentElement = appendContent()
    const cardElement = appendElement(contentElement, 'div', 'bt-cycle-calendar')
    renderMonth(cardElement, { chosenDate: todayDate, shownMonthFirstDate: todayDate.slice(0, 7) + '-01' }, () => {}, () => {})
    for (const oneButton of cardElement.querySelectorAll('button')) oneButton.disabled = true
    renderSymptomChoice(contentElement, { topics, cycleWords }, {
      onSymptomPicked: (itemName) => showSymptomEntry({ itemName }),
      onTopicPicked: (topicId) => eventCallbacks.onTopicPicked(topicId),
      onNotHavingPeriodsPicked: () => eventCallbacks.onNotHavingPeriodsRequested(null, todayDate)
    })
    appendCancelAndSave(appendFooter(), { checkWhetherIsChanged: () => false })
  }

  // --- Averages

  function showAverages() {
    const contentElement = appendElement(rootElement, 'div', 'bt-cycle-overview-content bt-cycle-overview-content--averages')
    renderPhaseStatistics(contentElement, {
      cycle, cyclePhases, listedItems: listItems(shownEntries), temperatureReadings: listTemperatureReadings(shownEntries, temperatureUnit), temperatureUnit, cycleWords,
      shownPhaseType, hasFolderTabs: true, showsTopics: topics.length > 0,
      emptyTopicsText: topics.every(({ topicId }) => hiddenTopicIds.includes(topicId)) ? 'No topics are chosen.' : undefined
    }, {
      onPhaseShown(phaseType) { shownPhaseType = phaseType },
      appendSourceNumber: createSourceNumbers(rootElement),
      appendTopicsButton
    })
    appendTodayAndNavigation(appendFooter())
  }
  function appendTopicsButton(containerElement) {
    if (topics.length === 0) return
    const shownCount = topics.filter(({ topicId }) => !hiddenTopicIds.includes(topicId)).length
    const topicsButton = appendElement(containerElement, 'button', 'bt-cycle-overview-topics-button',
      (shownCount === topics.length ? 'All topics' : shownCount + ' of ' + topics.length + ' topics') + ' ▾')
    topicsButton.setAttribute('data-choose-topics', '')
    topicsButton.setAttribute('aria-haspopup', 'dialog')
    topicsButton.addEventListener('click', () => renderTopicSelection(rootElement, { topics, hiddenTopicIds }, {
      onDone(changedIds) {
        if (JSON.stringify(changedIds) === JSON.stringify([...hiddenTopicIds].sort())) return
        eventCallbacks.onHiddenTopicsChangeRequested(changedIds, { shownViewName: 'Overview', shownPhaseType })
      }
    }))
  }

  // --- Entries

  function openCycleEntry(cycleEntry, calendarDate) {
    if (cycleEntry.item === notHavingPeriods.item) eventCallbacks.onNotHavingPeriodsRequested(cycleEntry, calendarDate)
    else showSymptomEntry({ itemName: cycleEntry.item, editedEntry: cycleEntry })
  }
  function showEntries(shownDate) {
    const contentElement = appendContent()
    // The footer first: it decides how far the list can be scrolled.
    appendTodayAndNavigation(appendFooter())
    const keepPlace = () => ({ shownViewName: 'Entries', scrollPosition: contentElement.scrollTop })
    renderCycleEntriesView(contentElement, { listedItems: allItems, periods, spottingDates, todayDate, shownDate, cycleWords }, {
      onPeriodDayRemoved(calendarDate) {
        const changedPeriods = togglePeriodDay(periods, calendarDate)
        const removedCount = listDatesOfPeriods(periods).length - listDatesOfPeriods(changedPeriods).length
        askThenContinue(removedCount === 1 ? 'Remove this ' + cycleWords.period.toLowerCase() + ' day?' : 'Remove this ' + cycleWords.period.toLowerCase() + ' day and the ' + (removedCount - 1) + ' after it?', false,
          () => eventCallbacks.onDaysMarked({ periods: changedPeriods, spottingDates }, keepPlace()))
      },
      onSpottingDayRemoved(calendarDate) {
        askThenContinue('Remove this ' + cycleWords.spotting.toLowerCase() + ' day?', false,
          () => eventCallbacks.onDaysMarked({ periods, spottingDates: spottingDates.filter((oneDate) => oneDate !== calendarDate) }, keepPlace()))
      },
      onItemRemoved(listedItem) {
        askThenContinue('Remove “' + listedItem.titleText + '”?', false, () => (listedItem.sourceType === 'cycle'
          ? eventCallbacks.onCycleEntryRemoved(listedItem.storedEntry, keepPlace())
          : eventCallbacks.onTopicEntryRemoved(listedItem.storedEntry, keepPlace())))
      }
    })
    if (applicationState.scrollPosition && !shownDate) contentElement.scrollTop = applicationState.scrollPosition
  }

  showView(shownViewName, applicationState.shownDate || null)

  return function cleanupCycleOverviewScreen() {
    clearScreen()
    rootElement.classList.remove('bt-cycle-overview-shell')
    showCycleColors(rootElement, null)
  }
}
