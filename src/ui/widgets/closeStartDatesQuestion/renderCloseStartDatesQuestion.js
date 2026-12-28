// Period start dates that are too close together: the user keeps or removes any of
// them (user, 2026-12-27). They are saved already, and all are kept from the start.
//
// Signature: renderCloseStartDatesQuestion(rootElement, applicationState, eventCallbacks)
//   applicationState: { closeStarts (see findCloseStartsToAskAbout), flowDates:
//                       the days with logged bleeding }
//   eventCallbacks:   { onAnswered(answers) } (see answerCloseStarts)

import { countCalendarDaysBetweenDateStrings } from '../../../cycles/countCalendarDaysBetweenDateStrings.js'
import { formatCalendarDateRange } from '../../formatting/formatCalendarDateRange.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'

const TITLE_TEXT = 'Period start dates close together'
const formatDateWithYear = (calendarDate) => formatShortCalendarDate(calendarDate) + ', ' + calendarDate.slice(0, 4)

function describeDaysLater(earlierDate, laterDate) {
  const dayCount = countCalendarDaysBetweenDateStrings(earlierDate, laterDate)
  if (dayCount === 0) return 'The same day'
  return dayCount + (dayCount === 1 ? ' day later' : ' days later')
}

function describeButton(keptCount, removedCount) {
  if (removedCount === 0) return 'Keep all ' + keptCount
  return keptCount === 0 ? 'Remove all ' + removedCount : 'Keep ' + keptCount + ', remove ' + removedCount
}

export function renderCloseStartDatesQuestion(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const { closeStarts: { periods, periodBefore, periodAfter, minimumDays }, flowDates } = applicationState
  const answers = periods.map(({ startDate }) => ({ startDate, isKept: true }))

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const questionElement = appendElement(rootElement, 'div', 'bt-period-question-wizard bt-pop-up')
  questionElement.setAttribute('role', 'dialog')
  questionElement.setAttribute('aria-modal', 'true')
  questionElement.setAttribute('aria-label', TITLE_TEXT)
  const cardElement = appendElement(questionElement, 'div', 'bt-period-question-wizard-card bt-pop-up-card')
  appendElement(cardElement, 'h2', 'bt-cycle-setup-question-title', TITLE_TEXT)
  const contentElement = appendElement(cardElement, 'div', 'bt-period-question-wizard-content bt-scrolling-content')

  const explanationElement = appendElement(contentElement, 'p', 'bt-close-start-dates-question-text', 'Each of these is the ')
  appendElement(explanationElement, 'strong', '', 'first day of a period')
  explanationElement.append(', not a day with symptoms. Start dates less than ' + minimumDays + ' days apart are ignored and not part of your averages.')
  appendElement(contentElement, 'p', 'bt-close-start-dates-question-text', 'Uncheck a date to remove it.')

  const listElement = appendElement(contentElement, 'div', 'bt-close-start-dates-question-list')
  if (periodBefore) appendElement(listElement, 'p', 'bt-close-start-dates-question-reference', 'Period before: ' + formatDateWithYear(periodBefore.startDate))
  periods.forEach(appendDate)
  if (periodAfter) appendElement(listElement, 'p', 'bt-close-start-dates-question-reference', 'Period after: ' + formatDateWithYear(periodAfter.startDate))
  appendElement(contentElement, 'p', 'bt-close-start-dates-question-text', 'The symptoms you logged stay either way.')

  const actionBar = appendElement(cardElement, 'div', 'bt-fixed-bottom-action-bar')
  const saveButton = appendElement(actionBar, 'button', 'bt-cycle-setup-forward-button')
  saveButton.type = 'button'
  saveButton.addEventListener('click', () => eventCallbacks.onAnswered(answers))
  showCounts()

  function showCounts() {
    const keptCount = answers.filter((oneAnswer) => oneAnswer.isKept).length
    saveButton.textContent = describeButton(keptCount, answers.length - keptCount)
  }

  function appendDate({ startDate, endDate }, periodIndex) {
    const rowElement = appendElement(listElement, 'label', 'bt-close-start-dates-question-row')
    const keepCheckbox = ownerDocument.createElement('input')
    keepCheckbox.type = 'checkbox'
    keepCheckbox.checked = true
    keepCheckbox.className = 'bt-close-start-dates-question-checkbox'
    rowElement.appendChild(keepCheckbox)
    const textElement = appendElement(rowElement, 'span', '')
    appendElement(textElement, 'span', 'bt-close-start-dates-question-date', formatDateWithYear(startDate))
    const appendDetail = (detailText) => appendElement(textElement, 'span', 'bt-close-start-dates-question-detail', detailText)
    if (periodIndex > 0) appendDetail(describeDaysLater(periods[periodIndex - 1].startDate, startDate))
    const ownFlowDates = flowDates.filter((oneDate) => oneDate >= startDate && oneDate <= endDate)
    appendDetail(ownFlowDates.length > 0 ? 'Bleeding: ' + formatCalendarDateRange(ownFlowDates[0], ownFlowDates.at(-1)) : 'No bleeding logged')
    const choiceElement = appendElement(rowElement, 'span', 'bt-close-start-dates-question-choice', 'Keep')

    keepCheckbox.addEventListener('change', function changeChoice() {
      answers[periodIndex] = { startDate, isKept: keepCheckbox.checked }
      rowElement.classList.toggle('bt-close-start-dates-question-row--removed', !keepCheckbox.checked)
      choiceElement.textContent = keepCheckbox.checked ? 'Keep' : 'Remove'
      showCounts()
    })
  }

  return function cleanupCloseStartDatesQuestion() {
    questionElement.remove()
  }
}
