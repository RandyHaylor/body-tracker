// Little wizard shown after saving flow that does not fit the person's pattern:
// "Is this your period?", then "What day did it start?". The flow is already
// saved either way. No "ask me later": it says the dates can be changed later
// (user, 2026-12-24). Nothing is preselected; no native inputs.
//
// Signature: renderPeriodQuestionWizard(rootElement, applicationState, eventCallbacks)
//   applicationState: { bleeding: { startDate, endDate }, periods, isNotHavingPeriods?:
//                       that is logged without an end, so it asks whether it ended }
//   eventCallbacks:   { onPeriodConfirmed(startDate), onPeriodDenied() }

import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { formatCalendarDateRange } from '../../formatting/formatCalendarDateRange.js'
import { renderCalendarDayPicker } from '../calendarDayPicker/renderCalendarDayPicker.js'

// Only keeps the month arrows from going back forever.
const EARLIEST_START_DAYS_BEFORE_BLEEDING = 30

export function renderPeriodQuestionWizard(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const { bleeding, periods, isNotHavingPeriods } = applicationState
  let chosenStartDate = null

  const wizardElement = ownerDocument.createElement('div')
  wizardElement.className = 'bt-period-question-wizard bt-pop-up'
  wizardElement.setAttribute('role', 'dialog')
  wizardElement.setAttribute('aria-modal', 'true')
  rootElement.appendChild(wizardElement)

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  function appendCardWithTitle(titleText, helpText) {
    wizardElement.replaceChildren()
    wizardElement.setAttribute('aria-label', titleText)
    const cardElement = appendElement(wizardElement, 'div', 'bt-period-question-wizard-card bt-pop-up-card')
    const contentElement = appendElement(cardElement, 'div', 'bt-period-question-wizard-content bt-scrolling-content')
    appendElement(contentElement, 'h2', 'bt-cycle-setup-question-title', titleText)
    appendElement(contentElement, 'p', 'bt-cycle-setup-help', helpText)
    return { cardElement, contentElement }
  }

  function showPeriodQuestion() {
    const { cardElement } = appendCardWithTitle(
      isNotHavingPeriods ? 'Did “Not having periods” end, or is this not a period?' : 'Is this your period?', 'You logged flow on ' + formatCalendarDateRange(bleeding.startDate, bleeding.endDate) + '.'
    )
    const buttonRow = appendElement(cardElement, 'div', 'bt-fixed-bottom-action-bar bt-period-question-wizard-button-row' + (isNotHavingPeriods ? ' bt-period-question-wizard-button-row--long' : ''))
    appendElement(buttonRow, 'button', 'bt-cycle-setup-not-sure-button', isNotHavingPeriods ? 'This is not a period' : 'No')
      .addEventListener('click', () => eventCallbacks.onPeriodDenied())
    appendElement(buttonRow, 'button', 'bt-cycle-setup-forward-button', isNotHavingPeriods ? 'It ended, this is my period' : 'Yes').addEventListener('click', showStartQuestion)
  }

  function findEarliestStartDate() {
    const earliestDate = addCalendarDaysToDateString(bleeding.startDate, -EARLIEST_START_DAYS_BEFORE_BLEEDING)
    // Up to the start of the period before it: this may be that one, going on.
    return periods
      .map((onePeriod) => onePeriod.startDate)
      .filter((oneDate) => oneDate < bleeding.startDate)
      .reduce((latestDate, oneDate) => (oneDate > latestDate ? oneDate : latestDate), earliestDate)
  }

  function showStartQuestion() {
    chosenStartDate = null
    const { cardElement, contentElement } = appendCardWithTitle('What day did it start?', 'You can change these dates later in My Cycle.')
    renderCalendarDayPicker(contentElement, {
      selectedDate: null,
      firstShownDate: bleeding.startDate,
      minimumDate: findEarliestStartDate(),
      maximumDate: bleeding.endDate
    }, {
      onDaySelected(calendarDate) {
        chosenStartDate = calendarDate
        saveButton.disabled = false
      }
    })
    const buttonRow = appendElement(cardElement, 'div', 'bt-fixed-bottom-action-bar bt-period-question-wizard-button-row')
    appendElement(buttonRow, 'button', 'bt-cycle-setup-not-sure-button', 'Back').addEventListener('click', showPeriodQuestion)
    const saveButton = appendElement(buttonRow, 'button', 'bt-cycle-setup-forward-button', 'Save')
    saveButton.disabled = true
    saveButton.addEventListener('click', () => eventCallbacks.onPeriodConfirmed(chosenStartDate))
  }
  showPeriodQuestion()

  return function cleanupPeriodQuestionWizard() {
    wizardElement.remove()
  }
}
