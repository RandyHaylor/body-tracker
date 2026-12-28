// Lets the user set a period's first and last day, for a period that is there or
// one they add. The last day can be left open ("Not sure"); it then follows the
// logged flow. A period with another one before it can be marked as an outlier.
// No native inputs.
//
// Signature: renderPeriodDatesEditor(rootElement, applicationState, eventCallbacks)
//   applicationState: { editedPeriod (null: a new one), otherPeriods, todayDate }
//   eventCallbacks:   { onSaveRequested({ startDate, endDate|null, isOutlier }), onCancelled() }

import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { renderCalendarDayPicker } from '../calendarDayPicker/renderCalendarDayPicker.js'

// Only keeps the month arrows from going back forever.
const EARLIEST_DATE_DAYS_AGO = 3650
const DAY_IS_TAKEN_TEXT = 'That day is already in a period.'

export function renderPeriodDatesEditor(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const { editedPeriod, otherPeriods, todayDate } = applicationState
  let chosenStartDate = editedPeriod ? editedPeriod.startDate : null
  let chosenEndDate = editedPeriod ? editedPeriod.endDate : null
  let isOutlier = Boolean(editedPeriod && editedPeriod.isOutlier)

  const editorElement = ownerDocument.createElement('div')
  editorElement.className = 'bt-period-dates-editor'
  rootElement.appendChild(editorElement)

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  function showQuestion({ titleText, pickerOptions, backText, handleBack, forwardText, handleForward, handleDaySelected, handleNotSure, showsOutlierSwitch }) {
    editorElement.replaceChildren()
    appendElement(editorElement, 'h3', 'bt-cycle-overview-day-title', titleText)
    const messageElement = ownerDocument.createElement('p')
    messageElement.className = 'bt-cycle-overview-note'
    messageElement.setAttribute('role', 'status')
    renderCalendarDayPicker(editorElement, pickerOptions, {
      onDaySelected(calendarDate) {
        const problemText = handleDaySelected(calendarDate)
        messageElement.textContent = problemText || ''
        forwardButton.disabled = Boolean(problemText)
      }
    })
    editorElement.appendChild(messageElement)
    if (showsOutlierSwitch) appendOutlierSwitch(editorElement)
    // They stick to the lower edge: the calendar is higher than a small screen.
    const actionBar = appendElement(editorElement, 'div', 'bt-period-dates-editor-buttons bt-fixed-bottom-action-bar bt-fixed-bottom-action-bar--in-page')
    if (handleNotSure) {
      appendElement(actionBar, 'button', 'bt-cycle-setup-not-sure-button', 'Not sure').addEventListener('click', handleNotSure)
    }
    const buttonRow = appendElement(actionBar, 'div', 'bt-period-question-wizard-button-row')
    appendElement(buttonRow, 'button', 'bt-cycle-setup-not-sure-button', backText).addEventListener('click', handleBack)
    const forwardButton = appendElement(buttonRow, 'button', 'bt-cycle-setup-forward-button', forwardText)
    forwardButton.disabled = pickerOptions.selectedDate === null
    forwardButton.addEventListener('click', handleForward)
  }

  function appendOutlierSwitch(parentElement) {
    const switchRow = appendElement(parentElement, 'div', 'bt-cycle-settings-row')
    appendElement(switchRow, 'span', '', 'Outlier')
    const switchButton = appendElement(switchRow, 'button', 'bt-cycle-settings-switch')
    switchButton.setAttribute('role', 'switch')
    switchButton.setAttribute('aria-label', 'Outlier')
    switchButton.setAttribute('aria-checked', String(isOutlier))
    switchButton.addEventListener('click', function toggleOutlier() {
      isOutlier = !isOutlier
      switchButton.setAttribute('aria-checked', String(isOutlier))
    })
    appendElement(parentElement, 'p', 'bt-cycle-overview-note',
      'The cycle leading up to this period was an uncommon length. It is left out of averages and estimates.')
  }

  function readChosenPeriod(endDate) {
    return { startDate: chosenStartDate, endDate, isOutlier: isOutlier && checkWhetherPeriodComesBefore() }
  }

  function checkWhetherPeriodComesBefore() {
    return otherPeriods.some((onePeriod) => !onePeriod.isPredicted && onePeriod.startDate < chosenStartDate)
  }

  function showFirstDayQuestion() {
    showQuestion({
      titleText: 'First day of this period',
      pickerOptions: {
        selectedDate: chosenStartDate,
        minimumDate: addCalendarDaysToDateString(todayDate, -EARLIEST_DATE_DAYS_AGO),
        maximumDate: todayDate
      },
      backText: 'Cancel',
      handleBack: () => eventCallbacks.onCancelled(),
      forwardText: 'Next',
      handleForward: showLastDayQuestion,
      handleDaySelected(calendarDate) {
        const dayIsTaken = otherPeriods.some((onePeriod) => !onePeriod.isPredicted && calendarDate >= onePeriod.startDate && calendarDate <= onePeriod.endDate)
        if (dayIsTaken) return DAY_IS_TAKEN_TEXT
        chosenStartDate = calendarDate
        return null
      }
    })
  }

  function showLastDayQuestion() {
    const nextStartDate = otherPeriods.filter((onePeriod) => !onePeriod.isPredicted).map((onePeriod) => onePeriod.startDate).filter((oneDate) => oneDate > chosenStartDate).sort()[0]
    const latestDate = nextStartDate ? addCalendarDaysToDateString(nextStartDate, -1) : todayDate
    if (chosenEndDate !== null && (chosenEndDate < chosenStartDate || chosenEndDate > latestDate)) chosenEndDate = null
    showQuestion({
      titleText: 'Last day of this period',
      pickerOptions: {
        selectedDate: chosenEndDate, firstShownDate: chosenStartDate, minimumDate: chosenStartDate, maximumDate: latestDate
      },
      backText: 'Back',
      handleBack: showFirstDayQuestion,
      forwardText: 'Save',
      handleForward: () => eventCallbacks.onSaveRequested(readChosenPeriod(chosenEndDate)),
      handleDaySelected(calendarDate) {
        chosenEndDate = calendarDate
        return null
      },
      handleNotSure: () => eventCallbacks.onSaveRequested(readChosenPeriod(null)),
      showsOutlierSwitch: checkWhetherPeriodComesBefore()
    })
  }
  showFirstDayQuestion()

  return function cleanupPeriodDatesEditor() {
    editorElement.remove()
  }
}
