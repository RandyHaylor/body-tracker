// After a period that came later than the longest cycle that counts: what about the
// estimated ones in between? They are already saved as estimates, and that is
// what is chosen from the start (user, 2026-12-27). One window for all of them.
// Dates are picked in a window on top, so nothing here moves.
//
// Signature: renderMissedPeriodsQuestion(rootElement, applicationState, eventCallbacks)
//   applicationState: { missedPeriods: { earlierStartDate, laterStartDate,
//                                        estimates: [{ startDate, endDate }] } }
//   eventCallbacks:   { onAnswered(answers) } (see answerMissedPeriods)

import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'
import { renderCalendarDayPicker } from '../calendarDayPicker/renderCalendarDayPicker.js'
import { renderSetValuePopOver } from '../setValuePopOver/renderSetValuePopOver.js'

export function renderMissedPeriodsQuestion(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const { earlierStartDate, laterStartDate, estimates } = applicationState.missedPeriods
  const answers = estimates.map((oneEstimate) => ({ estimatedStartDate: oneEstimate.startDate, answer: 'keep' }))
  const titleText = estimates.length === 1 ? 'Estimated period in between' : 'Estimated periods in between'

  const questionElement = ownerDocument.createElement('div')
  questionElement.className = 'bt-period-question-wizard bt-pop-up'
  questionElement.setAttribute('role', 'dialog')
  questionElement.setAttribute('aria-modal', 'true')
  questionElement.setAttribute('aria-label', titleText)
  rootElement.appendChild(questionElement)

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  // The day this answer stands for; null if there was no period.
  const readDate = ({ answer, startDate, estimatedStartDate }) => (answer === 'none' ? null : startDate || estimatedStartDate)

  function openDatePicker(answerIndex, handleDate) {
    const previousDate = answers.slice(0, answerIndex).map(readDate).filter(Boolean).pop() || earlierStartDate
    const nextDate = answers.slice(answerIndex + 1).map(readDate).filter(Boolean)[0] || laterStartDate
    const { startDate, estimatedStartDate } = answers[answerIndex]
    const { bodyElement, closePopOver } = renderSetValuePopOver(questionElement, { titleText: 'First day of this period', hasOkButton: false }, { onClosed() {} })
    renderCalendarDayPicker(bodyElement, {
      selectedDate: startDate || null, firstShownDate: estimatedStartDate,
      minimumDate: addCalendarDaysToDateString(previousDate, 1), maximumDate: addCalendarDaysToDateString(nextDate, -1)
    }, {
      onDaySelected(calendarDate) {
        closePopOver()
        handleDate(calendarDate)
      }
    })
  }

  function appendEstimate(listElement, oneEstimate, answerIndex) {
    const nameText = 'Around ' + formatShortCalendarDate(oneEstimate.startDate)
    const rowElement = appendElement(listElement, 'div', 'bt-missed-periods-question-row')
    rowElement.setAttribute('data-estimated-date', oneEstimate.startDate)
    rowElement.setAttribute('role', 'radiogroup')
    rowElement.setAttribute('aria-label', nameText + ', estimated')
    appendElement(rowElement, 'p', 'bt-missed-periods-question-name', nameText + '*')

    function appendChoice(choiceName, handleTap) {
      const choiceButton = appendElement(rowElement, 'button', 'bt-cycle-setup-choice-button bt-missed-periods-question-choice')
      choiceButton.setAttribute('role', 'radio')
      choiceButton.addEventListener('click', handleTap)
      return [choiceName, choiceButton]
    }
    function changeAnswer(changedFields) {
      answers[answerIndex] = { estimatedStartDate: oneEstimate.startDate, ...changedFields }
      showAnswer()
    }
    const choices = [
      appendChoice('date', () => openDatePicker(answerIndex, (startDate) => changeAnswer({ answer: 'date', startDate }))),
      appendChoice('keep', () => changeAnswer({ answer: 'keep' })),
      appendChoice('none', () => changeAnswer({ answer: 'none' }))
    ]
    function showAnswer() {
      const { answer, startDate } = answers[answerIndex]
      const textByName = {
        date: startDate ? 'Real date: ' + formatShortCalendarDate(startDate) : 'Enter the real date',
        keep: 'Keep the estimate (skip)',
        none: 'I did not have a period'
      }
      for (const [choiceName, choiceButton] of choices) {
        choiceButton.textContent = textByName[choiceName]
        choiceButton.setAttribute('aria-checked', String(choiceName === answer))
      }
    }
    showAnswer()
  }

  const cardElement = appendElement(questionElement, 'div', 'bt-period-question-wizard-card bt-pop-up-card')
  appendElement(cardElement, 'h2', 'bt-cycle-setup-question-title', titleText)
  appendElement(cardElement, 'p', 'bt-cycle-setup-help',
    'You logged periods on ' + formatShortCalendarDate(earlierStartDate) + ' and ' + formatShortCalendarDate(laterStartDate) + '. The app estimates '
      + (estimates.length === 1 ? 'one around ' + formatShortCalendarDate(estimates[0].startDate) : estimates.length + ' in between') + '.')
  const listElement = appendElement(cardElement, 'div', 'bt-missed-periods-question-list bt-scrolling-content')
  estimates.forEach((oneEstimate, answerIndex) => appendEstimate(listElement, oneEstimate, answerIndex))
  const actionBar = appendElement(cardElement, 'div', 'bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-cycle-setup-forward-button', 'Save').addEventListener('click', () => eventCallbacks.onAnswered(answers))

  return function cleanupMissedPeriodsQuestion() {
    questionElement.remove()
  }
}
