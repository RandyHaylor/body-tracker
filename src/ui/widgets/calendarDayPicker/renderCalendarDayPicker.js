// Our own month grid for picking one day. The phone's date picker is never
// used, so the system never handles the user's dates.
//
// Signature: renderCalendarDayPicker(rootElement, pickerOptions, eventCallbacks)
//   pickerOptions:  { selectedDate|null, minimumDate, maximumDate,
//                     firstShownDate? (its month opens first),
//                     hasOnlyOneMonth?: no title and no arrows } 'YYYY-MM-DD'
//   eventCallbacks: { onDaySelected(calendarDateString) }

import { formatMonthAndYear } from '../../formatting/formatMonthAndYear.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'

const WEEKDAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const WEEKDAY_SHORT_NAMES = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

function formatCalendarDateString(yearNumber, monthIndex, dayNumber) {
  return new Date(Date.UTC(yearNumber, monthIndex, dayNumber)).toISOString().slice(0, 10)
}

export function renderCalendarDayPicker(rootElement, pickerOptions, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const { minimumDate, maximumDate, hasOnlyOneMonth } = pickerOptions
  let selectedDate = pickerOptions.selectedDate || null
  // Any date in the shown month; only its year and month are used.
  let shownMonthDate = selectedDate || pickerOptions.firstShownDate || maximumDate

  const pickerElement = ownerDocument.createElement('div')
  pickerElement.className = 'bt-calendar-day-picker'
  rootElement.appendChild(pickerElement)

  function appendMonthArrow(headerRow, arrowText, accessibleLabel, monthShift, isDisabled) {
    const arrowButton = ownerDocument.createElement('button')
    arrowButton.type = 'button'
    arrowButton.className = 'bt-calendar-day-picker-month-arrow'
    arrowButton.textContent = arrowText
    arrowButton.setAttribute('aria-label', accessibleLabel)
    arrowButton.disabled = isDisabled
    arrowButton.addEventListener('click', function showOtherMonth() {
      const [yearNumber, monthNumber] = shownMonthDate.split('-').map(Number)
      shownMonthDate = formatCalendarDateString(yearNumber, monthNumber - 1 + monthShift, 1)
      rerenderPicker()
    })
    headerRow.appendChild(arrowButton)
  }

  function rerenderPicker() {
    pickerElement.replaceChildren()
    const [yearNumber, monthNumber] = shownMonthDate.split('-').map(Number)
    const shownMonthText = shownMonthDate.slice(0, 7)

    if (!hasOnlyOneMonth) {
      const headerRow = ownerDocument.createElement('div')
      headerRow.className = 'bt-calendar-day-picker-header'
      pickerElement.appendChild(headerRow)
      appendMonthArrow(headerRow, '‹', 'Previous month', -1, shownMonthText <= minimumDate.slice(0, 7))
      const monthTitle = ownerDocument.createElement('span')
      monthTitle.className = 'bt-calendar-day-picker-month-title'
      monthTitle.textContent = formatMonthAndYear(shownMonthDate)
      headerRow.appendChild(monthTitle)
      appendMonthArrow(headerRow, '›', 'Next month', 1, shownMonthText >= maximumDate.slice(0, 7))
    }

    const dayGrid = ownerDocument.createElement('div')
    dayGrid.className = 'bt-calendar-day-picker-grid'
    pickerElement.appendChild(dayGrid)
    for (const oneInitial of hasOnlyOneMonth ? WEEKDAY_SHORT_NAMES : WEEKDAY_INITIALS) {
      const weekdayLabel = ownerDocument.createElement('span')
      weekdayLabel.className = 'bt-calendar-day-picker-weekday'
      weekdayLabel.textContent = oneInitial
      dayGrid.appendChild(weekdayLabel)
    }

    const dayCountInMonth = new Date(Date.UTC(yearNumber, monthNumber, 0)).getUTCDate()
    const firstWeekdayIndex = new Date(Date.UTC(yearNumber, monthNumber - 1, 1)).getUTCDay()
    for (let dayNumber = 1; dayNumber <= dayCountInMonth; dayNumber++) {
      const calendarDate = formatCalendarDateString(yearNumber, monthNumber - 1, dayNumber)
      const dayButton = ownerDocument.createElement('button')
      dayButton.type = 'button'
      dayButton.className = 'bt-calendar-day-picker-day'
      dayButton.textContent = String(dayNumber)
      dayButton.setAttribute('data-calendar-date', calendarDate)
      dayButton.setAttribute('aria-label', formatShortCalendarDate(calendarDate))
      dayButton.setAttribute('aria-pressed', String(calendarDate === selectedDate))
      dayButton.disabled = calendarDate < minimumDate || calendarDate > maximumDate
      if (dayNumber === 1) dayButton.style.gridColumnStart = String(firstWeekdayIndex + 1)
      dayButton.addEventListener('click', function selectDay() {
        const previouslySelectedButton = dayGrid.querySelector('[aria-pressed="true"]')
        if (previouslySelectedButton) previouslySelectedButton.setAttribute('aria-pressed', 'false')
        dayButton.setAttribute('aria-pressed', 'true')
        selectedDate = calendarDate
        eventCallbacks.onDaySelected(calendarDate)
      })
      dayGrid.appendChild(dayButton)
    }
  }
  rerenderPicker()

  return function cleanupCalendarDayPicker() {
    pickerElement.remove()
  }
}
