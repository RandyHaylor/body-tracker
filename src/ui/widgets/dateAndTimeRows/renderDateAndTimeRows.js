// A date and a time to change, or two of each for a time range. Tapping a date
// opens the calendar, tapping a time the app's own number pad.
//
// Signature: renderDateAndTimeRows(parentElement, rowOptions, { onTimesChanged(times) })
//   times:      { startedAt: ISO or null for now,
//                 endedAt: ISO, null for no end yet, undefined without a range }
//   rowOptions: { times, canHaveRange: shows the "Time range" switch,
//                 endCanBeEmpty, accessibleName?: said before "date" and "time" }
// Changed times are shown right away. The caller checks them, and can show
// others with showTimes. A typed time counts once it is confirmed: OK, another
// tap here, or confirmTypedTime().
// Returns { showTimes(times), confirmTypedTime(): false if it is not a time }.

import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { formatClockTime } from '../../formatting/formatClockTime.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'
import { renderCalendarDayPicker } from '../calendarDayPicker/renderCalendarDayPicker.js'
import { renderClockTimePad } from '../clockTimePad/renderClockTimePad.js'
import { readCurrentMinute } from './readCurrentMinute.js'

const ROW_NAMES = ['startedAt', 'endedAt']
// Only keeps the month arrows from going back forever.
const EARLIEST_DATE_DAYS_AGO = 3650
const readNow = () => new Date().toISOString()

// The same clock time on another local calendar date.
function moveToCalendarDate(isoTimestamp, calendarDateString) {
  const clockTime = new Date(isoTimestamp)
  const [yearNumber, monthNumber, dayNumber] = calendarDateString.split('-').map(Number)
  return new Date(yearNumber, monthNumber - 1, dayNumber, clockTime.getHours(), clockTime.getMinutes()).toISOString()
}

function moveToClockTime(isoTimestamp, { hourNumber, minuteNumber }) {
  const movedTime = new Date(isoTimestamp)
  movedTime.setHours(hourNumber, minuteNumber, 0, 0)
  return movedTime.toISOString()
}

export function renderDateAndTimeRows(parentElement, rowOptions, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const { canHaveRange, endCanBeEmpty, accessibleName = '' } = rowOptions
  let shownTimes = { ...rowOptions.times }
  // { rowName, partName: 'date' or 'time' } whose calendar or number pad is open.
  let openedPart = null
  // undefined: nothing typed since the number pad opened; null: not a time.
  let typedTime

  const rowsElement = ownerDocument.createElement('div')
  rowsElement.className = 'bt-date-and-time-rows'
  parentElement.appendChild(rowsElement)

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const isRange = () => shownTimes.endedAt !== undefined
  const isEmptyEnd = (rowName) => rowName === 'endedAt' && shownTimes.endedAt === null
  const readTime = (rowName) => shownTimes[rowName] || readNow()

  function describePart(rowName, partName) {
    if (isEmptyEnd(rowName)) return partName === 'date' ? '– –' : '–:–'
    return partName === 'date'
      ? formatShortCalendarDate(convertIsoTimestampToLocalCalendarDateString(readTime(rowName)))
      : formatClockTime(readTime(rowName))
  }

  function buildTimeFromTyped(rowName) {
    const builtTime = moveToClockTime(readTime(rowName), typedTime)
    // An empty end has no day yet: take the last day on which this time has come.
    if (!isEmptyEnd(rowName) || builtTime <= readNow()) return builtTime
    return moveToCalendarDate(builtTime, addCalendarDaysToDateString(convertIsoTimestampToLocalCalendarDateString(builtTime), -1))
  }

  function changeTimes(changedTimes) {
    shownTimes = { ...shownTimes, ...changedTimes }
    openedPart = null
    typedTime = undefined
    rerenderRows()
    eventCallbacks.onTimesChanged({ ...shownTimes })
  }

  function confirmTypedTime() {
    if (typedTime === null) return false
    if (typedTime !== undefined) changeTimes({ [openedPart.rowName]: buildTimeFromTyped(openedPart.rowName) })
    return true
  }

  function openPart(partToOpen) {
    // What was typed and is not a time is given up.
    if (typedTime) confirmTypedTime()
    typedTime = undefined
    openedPart = partToOpen
    rerenderRows()
  }

  function appendRangeSwitch(rowElement) {
    const rangeSwitch = appendElement(rowElement, 'button', 'bt-date-and-time-rows-switch', 'Time range')
    rangeSwitch.setAttribute('role', 'switch')
    rangeSwitch.setAttribute('aria-checked', String(isRange()))
    rangeSwitch.addEventListener('click', function toggleRange() {
      if (typedTime) confirmTypedTime()
      const addedEnd = endCanBeEmpty ? null : readTime('startedAt')
      changeTimes({ endedAt: isRange() ? undefined : addedEnd })
    })
  }

  function appendOpenedPart(rowName, timeButton) {
    if (rowName === 'endedAt' && endCanBeEmpty && !isEmptyEnd(rowName)) {
      appendElement(rowsElement, 'button', 'bt-date-and-time-rows-no-end-button', 'No end yet')
        .addEventListener('click', () => changeTimes({ endedAt: null }))
    }
    if (openedPart.partName === 'date') {
      const todayDate = convertIsoTimestampToLocalCalendarDateString(readNow())
      renderCalendarDayPicker(rowsElement, {
        selectedDate: isEmptyEnd(rowName) ? null : convertIsoTimestampToLocalCalendarDateString(readTime(rowName)),
        minimumDate: addCalendarDaysToDateString(todayDate, -EARLIEST_DATE_DAYS_AGO), maximumDate: todayDate
      }, {
        onDaySelected(calendarDate) { changeTimes({ [rowName]: moveToCalendarDate(readTime(rowName), calendarDate) }) }
      })
    } else {
      const shownTime = new Date(readTime(rowName))
      renderClockTimePad(rowsElement, { hourNumber: shownTime.getHours(), minuteNumber: shownTime.getMinutes() }, {
        // Only the button's text changes, so the number pad stays as it is.
        onTimeTyped(newTypedTime) {
          typedTime = newTypedTime
          if (typedTime) timeButton.textContent = formatClockTime(buildTimeFromTyped(rowName)) + ' ▾'
        },
        // The start can stay "now" until it is saved.
        onNowChosen() { changeTimes({ [rowName]: rowName === 'startedAt' ? null : readCurrentMinute() }) },
        onDone() {
          if (typedTime) confirmTypedTime()
          else openPart(null)
        }
      })
    }
  }

  function rerenderRows() {
    rowsElement.replaceChildren()
    for (const rowName of isRange() ? ROW_NAMES : ROW_NAMES.slice(0, 1)) {
      const rowElement = appendElement(rowsElement, 'div', 'bt-date-and-time-rows-row')
      const partButtons = {}
      for (const partName of ['date', 'time']) {
        const isOpen = Boolean(openedPart) && openedPart.rowName === rowName && openedPart.partName === partName
        const partButton = appendElement(rowElement, 'button', 'bt-date-and-time-rows-button', describePart(rowName, partName) + ' ▾')
        partButton.setAttribute('data-time-part', partName)
        partButton.setAttribute('aria-expanded', String(isOpen))
        const partLabel = (accessibleName ? accessibleName + ', ' : '') + (rowName === 'startedAt' ? '' : 'end ') + partName
        partButton.setAttribute('aria-description', partLabel)
        partButton.addEventListener('click', () => openPart(isOpen ? null : { rowName, partName }))
        partButtons[partName] = partButton
      }
      if (canHaveRange && rowName === 'startedAt') appendRangeSwitch(rowElement)
      if (openedPart && openedPart.rowName === rowName) appendOpenedPart(rowName, partButtons.time)
    }
  }
  rerenderRows()

  return {
    showTimes(times) {
      shownTimes = { ...times }
      openedPart = null
      typedTime = undefined
      rerenderRows()
    },
    confirmTypedTime
  }
}
