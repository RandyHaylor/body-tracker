// Cycle setup wizard: one question per screen, read from
// src/policy/menstrualCycleSetup.questions.json. Nothing is preselected; every
// question except the timing choice has "Not sure". Reopened from the gear, it
// starts from the saved answers. No native inputs: only buttons.
//
// Signature: renderCycleSetupScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, lastPeriodStartDate|null, todayDate 'YYYY-MM-DD' }
//   eventCallbacks:   { onSaveRequested({ lastPeriodStartDate|null, earlierPeriodStartDates?,
//                       setupAnswers, timingMode, acceptedCycleLengths? }), onCancelled() }
//   earlierPeriodStartDates: only those added here, oldest first.
//   acceptedCycleLengths only when the usual length was outside the limits.
//   Periods are period records of the cycle, not among its answers.

import setupQuestionsJsonContents from '../../../policy/menstrualCycleSetup.questions.json' with { type: 'json' }
import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from '../../../cycles/countCalendarDaysBetweenDateStrings.js'
import { readAcceptedCycleLengths } from '../../../cycles/readAcceptedCycleLengths.js'
import { loadMenstrualCyclePolicyRuleValuesById } from '../../../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'
import { renderCalendarDayPicker } from '../../widgets/calendarDayPicker/renderCalendarDayPicker.js'
import { prependSmallMoon } from '../../widgets/cycleWordmark/prependSmallMoon.js'

const NOTHING_ANSWERED = {
  lastPeriodStartDate: null,
  usualCycleLengthDays: null,
  usualPeriodLengthDays: null,
  shortestCycleDays: null,
  longestCycleDays: null
}
const STEPPER_STEPS = [['−5', -5], ['−', -1], ['+', 1], ['+5', 5]]

export function renderCycleSetupScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const savedCycle = applicationState.cycle || {}
  const formerLimits = readAcceptedCycleLengths(savedCycle)
  const setupAnswers = {
    acceptedMinimumDays: formerLimits.minimumDays, acceptedMaximumDays: formerLimits.maximumDays,
    ...NOTHING_ANSWERED, ...savedCycle.setupAnswers, lastPeriodStartDate: applicationState.lastPeriodStartDate || null
  }
  // Without a cycle length the timing question was never asked, so nothing is
  // preselected if one is added now.
  let chosenTimingMode = setupAnswers.usualCycleLengthDays === null ? null : savedCycle.timingMode
  let shownQuestionIndex = 0
  let addedPeriodStartDates = []
  const minimumDaysBetweenStarts =
    loadMenstrualCyclePolicyRuleValuesById('menstrual.period.minimumDaysBetweenStarts').days

  rootElement.replaceChildren()
  rootElement.classList.add('bt-cycle-setup-shell')

  function createElementWithClass(tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    return createdElement
  }

  function checkWhetherUsualLengthIsOutsideLimits() {
    const usualLength = setupAnswers.usualCycleLengthDays
    return usualLength !== null && (usualLength < formerLimits.minimumDays || usualLength > formerLimits.maximumDays)
  }

  function listQuestionsToAsk() {
    return setupQuestionsJsonContents.questions.filter(
      (oneQuestion) => !oneQuestion.onlyWhenUsualLengthIsOutsideLimits || checkWhetherUsualLengthIsOutsideLimits()
    ).filter(
      (oneQuestion) => !oneQuestion.onlyWhenAnswered || setupAnswers[oneQuestion.onlyWhenAnswered] !== null
    )
  }

  const formatDateWithYear = (calendarDate) => formatShortCalendarDate(calendarDate) + ', ' + calendarDate.slice(0, 4)
  const checkWhetherSamePeriod = (oneDate, otherDate) => (
    Math.abs(countCalendarDaysBetweenDateStrings(oneDate, otherDate)) < minimumDaysBetweenStarts
  )
  const readLatestEarlierDate = () => addCalendarDaysToDateString(setupAnswers.lastPeriodStartDate, -minimumDaysBetweenStarts)

  // Going back and changing the last period can leave some no longer earlier.
  function listAddedEarlierDates() {
    if (setupAnswers.lastPeriodStartDate === null) return []
    return addedPeriodStartDates.filter((oneDate) => oneDate <= readLatestEarlierDate()).sort()
  }

  // Known periods and those added here, newest first. A date added close to a
  // known period takes its place.
  function listEarlierPeriodsToShow() {
    const addedDates = listAddedEarlierDates()
    const knownDates = (savedCycle.periods || [])
      .filter((onePeriod) => !onePeriod.isPredicted && onePeriod.startDate <= readLatestEarlierDate())
      .map((onePeriod) => onePeriod.startDate)
      .filter((knownDate) => !addedDates.some((addedDate) => checkWhetherSamePeriod(knownDate, addedDate)))
    return addedDates.map((startDate) => ({ startDate, wasAddedHere: true }))
      .concat(knownDates.map((startDate) => ({ startDate, wasAddedHere: false })))
      .sort((leftPeriod, rightPeriod) => (leftPeriod.startDate > rightPeriod.startDate ? -1 : 1))
  }

  function readAnswerFields(question) {
    return question.kind === 'daysRange' ? [question.shortestField, question.longestField] : [question.answerField]
  }

  function checkWhetherQuestionIsAnswered(question) {
    if (question.kind === 'timingChoice') return chosenTimingMode !== null
    if (question.kind === 'earlierPeriodStarts') return true
    return readAnswerFields(question).every((oneField) => setupAnswers[oneField] !== null)
  }

  function goForwardOrSave() {
    if (shownQuestionIndex < listQuestionsToAsk().length - 1) {
      shownQuestionIndex += 1
      rerenderQuestion()
      return
    }
    const { lastPeriodStartDate, acceptedMinimumDays, acceptedMaximumDays, ...savedSetupAnswers } = setupAnswers
    const earlierPeriodStartDates = listAddedEarlierDates()
    eventCallbacks.onSaveRequested({
      lastPeriodStartDate,
      ...(earlierPeriodStartDates.length > 0 ? { earlierPeriodStartDates } : {}),
      setupAnswers: savedSetupAnswers,
      timingMode: setupAnswers.usualCycleLengthDays === null ? 'logsOnly' : chosenTimingMode,
      ...(checkWhetherUsualLengthIsOutsideLimits()
        ? { acceptedCycleLengths: { minimumDays: acceptedMinimumDays, maximumDays: acceptedMaximumDays } }
        : {})
    })
  }

  function appendDaysStepper(parentElement, stepperLabel, answerField, stepperLimits, handleChange) {
    const stepperElement = createElementWithClass('div', 'bt-cycle-setup-stepper')
    if (stepperLabel) stepperElement.appendChild(createElementWithClass('span', 'bt-cycle-setup-stepper-label', stepperLabel))
    const controlsRow = createElementWithClass('div', 'bt-cycle-setup-stepper-controls')
    stepperElement.appendChild(controlsRow)
    const currentDays = setupAnswers[answerField]
    STEPPER_STEPS.forEach(([stepLabel, stepDays], stepIndex) => {
      if (stepIndex === 2) {
        const valueGroup = createElementWithClass('span', 'bt-cycle-setup-stepper-value-group')
        valueGroup.appendChild(createElementWithClass('span', 'bt-cycle-setup-stepper-value', currentDays === null ? '–' : String(currentDays)))
        valueGroup.appendChild(createElementWithClass('span', 'bt-cycle-setup-stepper-unit', 'days'))
        controlsRow.appendChild(valueGroup)
      }
      const stepButton = createElementWithClass('button', 'bt-cycle-setup-stepper-button', stepLabel)
      stepButton.setAttribute('aria-label', (stepperLabel ? stepperLabel + ', ' : '') + (stepDays > 0 ? 'add ' : 'subtract ') + Math.abs(stepDays))
      stepButton.addEventListener('click', function changeDays() {
        // The first tap only shows the starting number.
        const requestedDays = currentDays === null ? stepperLimits.firstShownDays : currentDays + stepDays
        setupAnswers[answerField] = Math.min(Math.max(requestedDays, stepperLimits.minimumDays), stepperLimits.maximumDays)
        if (handleChange) handleChange(setupAnswers[answerField])
        rerenderQuestion()
      })
      controlsRow.appendChild(stepButton)
    })
    parentElement.appendChild(stepperElement)
  }

  // Every tap on a day adds a period; the calendar then shows the month before
  // the earliest one, where the next is likely to be. After removing one it shows
  // that one's month, to correct it. The list is below the calendar, so the
  // calendar stays in place as it grows.
  function renderEarlierPeriodControls(parentElement, question, removedDate) {
    parentElement.replaceChildren()
    const earlierPeriods = listEarlierPeriodsToShow()
    const earliestKnownDate = earlierPeriods.length > 0 ? earlierPeriods.at(-1).startDate : setupAnswers.lastPeriodStartDate
    const minimumDate = addCalendarDaysToDateString(applicationState.todayDate, -question.earliestDaysAgo)
    const lastDayOfMonthBefore = addCalendarDaysToDateString(earliestKnownDate.slice(0, 8) + '01', -1)
    parentElement.appendChild(createElementWithClass('p', 'bt-cycle-setup-add-date-label',
      earlierPeriods.length > 0 ? 'Add another period start date' : 'Add a period start date'))
    renderCalendarDayPicker(parentElement, {
      selectedDate: null,
      minimumDate,
      maximumDate: readLatestEarlierDate(),
      firstShownDate: removedDate || (lastDayOfMonthBefore > minimumDate ? lastDayOfMonthBefore : minimumDate)
    }, {
      onDaySelected(calendarDate) {
        addedPeriodStartDates = addedPeriodStartDates
          .filter((oneDate) => !checkWhetherSamePeriod(oneDate, calendarDate)).concat([calendarDate])
        renderEarlierPeriodControls(parentElement, question)
      }
    })
    if (earlierPeriods.length === 0) return
    const dateList = createElementWithClass('ul', 'bt-cycle-setup-date-list')
    parentElement.appendChild(dateList)
    for (const { startDate, wasAddedHere } of earlierPeriods) {
      const listItem = createElementWithClass('li', 'bt-cycle-setup-listed-date')
      listItem.appendChild(createElementWithClass('span', 'bt-cycle-setup-listed-date-text', formatDateWithYear(startDate)))
      if (wasAddedHere) {
        const removeButton = createElementWithClass('button', 'bt-cycle-setup-listed-date-remove', '×')
        removeButton.setAttribute('aria-label', 'Remove ' + formatDateWithYear(startDate))
        removeButton.addEventListener('click', function removeAddedDate() {
          addedPeriodStartDates = addedPeriodStartDates.filter((oneDate) => oneDate !== startDate)
          renderEarlierPeriodControls(parentElement, question, startDate)
        })
        listItem.appendChild(removeButton)
      }
      dateList.appendChild(listItem)
    }
  }

  function appendAnswerControls(parentElement, question) {
    if (question.kind === 'date') {
      const earliestDate = addCalendarDaysToDateString(applicationState.todayDate, -question.earliestDaysAgo)
      const savedDate = setupAnswers[question.answerField]
      renderCalendarDayPicker(parentElement, {
        selectedDate: savedDate,
        minimumDate: savedDate && savedDate < earliestDate ? savedDate : earliestDate,
        maximumDate: applicationState.todayDate
      }, {
        onDaySelected(calendarDate) {
          setupAnswers[question.answerField] = calendarDate
          updateForwardButton()
        }
      })
    } else if (question.kind === 'earlierPeriodStarts') {
      renderEarlierPeriodControls(parentElement, question)
    } else if (question.kind === 'days') {
      appendDaysStepper(parentElement, null, question.answerField, question)
    } else if (question.kind === 'daysRange') {
      // Any length is allowed, whatever the usual length. Moving one past the
      // other takes the other along.
      const { shortestField, longestField, minimumDays, maximumDays } = question
      const firstShownDays = setupAnswers.usualCycleLengthDays || question.firstShownDays
      appendDaysStepper(parentElement, 'Shortest', shortestField, {
        firstShownDays: Math.min(firstShownDays, setupAnswers[longestField] || firstShownDays), minimumDays, maximumDays
      }, function keepLongestAtLeast(shortestDays) {
        if (setupAnswers[longestField] !== null) setupAnswers[longestField] = Math.max(setupAnswers[longestField], shortestDays)
      })
      appendDaysStepper(parentElement, 'Longest', longestField, {
        firstShownDays: Math.max(firstShownDays, setupAnswers[shortestField] || firstShownDays), minimumDays, maximumDays
      }, function keepShortestAtMost(longestDays) {
        if (setupAnswers[shortestField] !== null) setupAnswers[shortestField] = Math.min(setupAnswers[shortestField], longestDays)
      })
    } else {
      for (const oneChoice of question.choices) {
        const choiceButton = createElementWithClass('button', 'bt-cycle-setup-choice-button', oneChoice.label)
        choiceButton.setAttribute('aria-pressed', String(chosenTimingMode === oneChoice.timingMode))
        choiceButton.addEventListener('click', function chooseTiming() {
          chosenTimingMode = oneChoice.timingMode
          rerenderQuestion()
        })
        parentElement.appendChild(choiceButton)
        parentElement.appendChild(createElementWithClass('p', 'bt-cycle-setup-help', oneChoice.help))
      }
    }
  }

  let forwardButton = null
  function updateForwardButton() {
    const questionsToAsk = listQuestionsToAsk()
    forwardButton.textContent = shownQuestionIndex === questionsToAsk.length - 1 ? 'Save' : 'Next'
    forwardButton.disabled = !checkWhetherQuestionIsAnswered(questionsToAsk[shownQuestionIndex])
  }

  function rerenderQuestion() {
    rootElement.replaceChildren()
    const shownQuestion = listQuestionsToAsk()[shownQuestionIndex]

    const contentElement = createElementWithClass('div', 'bt-cycle-setup-content')
    rootElement.appendChild(contentElement)
    const titleElement = createElementWithClass('h2', 'bt-cycle-setup-question-title', shownQuestion.title)
    prependSmallMoon(titleElement)
    contentElement.appendChild(titleElement)
    contentElement.appendChild(createElementWithClass('p', 'bt-cycle-setup-help', shownQuestion.help.replace('{usualLength}', setupAnswers.usualCycleLengthDays)))
    const answerCard = createElementWithClass('div', 'bt-cycle-setup-answer-card')
    contentElement.appendChild(answerCard)

    if (shownQuestion.kind !== 'timingChoice' && shownQuestion.canBeAnsweredNotSure !== false) {
      const notSureButton = createElementWithClass('button', 'bt-cycle-setup-not-sure-button', 'Not sure')
      notSureButton.addEventListener('click', function answerNotSure() {
        for (const oneField of readAnswerFields(shownQuestion)) setupAnswers[oneField] = null
        goForwardOrSave()
      })
      contentElement.appendChild(notSureButton)
    }

    const actionBar = createElementWithClass('div', 'bt-cycle-setup-action-bar bt-fixed-bottom-action-bar')
    rootElement.appendChild(actionBar)
    const backButton = createElementWithClass('button', 'bt-cycle-setup-back-button bt-themed-back-button', shownQuestionIndex === 0 ? 'Cancel' : 'Back')
    backButton.addEventListener('click', function goBackOrCancel() {
      if (shownQuestionIndex === 0) {
        eventCallbacks.onCancelled()
        return
      }
      shownQuestionIndex -= 1
      rerenderQuestion()
    })
    actionBar.appendChild(backButton)
    forwardButton = createElementWithClass('button', 'bt-cycle-setup-forward-button')
    forwardButton.addEventListener('click', goForwardOrSave)
    actionBar.appendChild(forwardButton)

    appendAnswerControls(answerCard, shownQuestion)
    updateForwardButton()
  }
  rerenderQuestion()

  return function cleanupCycleSetupScreen() {
    rootElement.classList.remove('bt-cycle-setup-shell')
    rootElement.replaceChildren()
  }
}
