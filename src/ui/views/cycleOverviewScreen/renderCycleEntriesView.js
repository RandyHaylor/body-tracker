// Everything logged, by date, the newest first (user, 2026-12-29): marked days, symptoms
// and entries of topics. A marked day can only be removed; the others open to be changed.
//
// Signature: renderCycleEntriesView(parentElement, viewState, eventCallbacks)
//   viewState: { listedItems (see listOverviewItems), periods, spottingDates, todayDate,
//                shownDate|null: scrolled to, cycleWords }
//   eventCallbacks: { onPeriodDayRemoved(calendarDate), onSpottingDayRemoved(calendarDate),
//                     onItemRemoved(listedItem) }

import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { countCalendarDaysBetweenDateStrings } from '../../../cycles/countCalendarDaysBetweenDateStrings.js'
import { formatClockTime } from '../../formatting/formatClockTime.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'

const listDatesBetween = (startDate, endDate) => Array.from(
  { length: countCalendarDaysBetweenDateStrings(startDate, endDate) + 1 }, (unusedValue, dayIndex) => addCalendarDaysToDateString(startDate, dayIndex)
)

export function renderCycleEntriesView(parentElement, viewState, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const { listedItems, periods, spottingDates, todayDate, shownDate, cycleWords } = viewState
  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const rowsByDate = new Map()
  const addRow = (calendarDate, buildRow) => rowsByDate.set(calendarDate, (rowsByDate.get(calendarDate) || []).concat([buildRow]))
  function buildRow({ rowText, timeText, handleOpen, handleRemove, markedKind }) {
    return function appendRow(cardElement) {
      const rowElement = appendElement(cardElement, 'div', 'bt-cycle-entries-row' + (markedKind ? ' bt-cycle-entries-row--' + markedKind : ''))
      const openElement = appendElement(rowElement, handleOpen ? 'button' : 'span', 'bt-cycle-entries-row-open')
      appendElement(openElement, 'span', 'bt-cycle-overview-item-title', rowText)
      if (timeText) appendElement(openElement, 'span', 'bt-cycle-overview-item-time', timeText + '  ›')
      if (handleOpen) openElement.addEventListener('click', handleOpen)
      const removeButton = appendElement(rowElement, 'button', 'bt-cycle-entries-row-remove', '✕')
      removeButton.setAttribute('aria-label', 'Remove ' + rowText)
      removeButton.addEventListener('click', handleRemove)
    }
  }
  for (const { startDate, endDate } of periods) {
    for (const oneDate of listDatesBetween(startDate, endDate).filter((calendarDate) => calendarDate <= todayDate)) {
      addRow(oneDate, buildRow({ rowText: cycleWords.period, markedKind: 'period', handleRemove: () => eventCallbacks.onPeriodDayRemoved(oneDate) }))
    }
  }
  for (const oneDate of spottingDates) {
    addRow(oneDate, buildRow({ rowText: cycleWords.spotting, markedKind: 'spotting', handleRemove: () => eventCallbacks.onSpottingDayRemoved(oneDate) }))
  }
  for (const oneItem of listedItems.filter(({ symptomKey }) => symptomKey !== 'cycle spotting')) {
    const lastDate = oneItem.lastDate < todayDate ? oneItem.lastDate : todayDate
    for (const oneDate of listDatesBetween(oneItem.firstDate, lastDate > oneItem.firstDate ? lastDate : oneItem.firstDate)) {
      addRow(oneDate, buildRow({
        rowText: oneItem.titleText, timeText: oneItem.firstDate === oneItem.lastDate ? formatClockTime(oneItem.startedAt) : oneItem.timeText,
        handleOpen: () => oneItem.openItem(oneDate), handleRemove: () => eventCallbacks.onItemRemoved(oneItem)
      }))
    }
  }

  const listElement = appendElement(parentElement, 'div', 'bt-cycle-entries-list')
  if (rowsByDate.size === 0) appendElement(listElement, 'p', 'bt-cycle-overview-note', 'Nothing is logged yet.')
  for (const oneDate of [...rowsByDate.keys()].sort().reverse()) {
    const cardElement = appendElement(listElement, 'section', 'bt-cycle-overview-card')
    cardElement.setAttribute('data-entries-date', oneDate)
    const weekdayName = new Date(oneDate + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })
    appendElement(cardElement, 'h3', 'bt-cycle-overview-day-title', (oneDate === todayDate ? 'Today' : weekdayName) + ', ' + formatShortCalendarDate(oneDate))
    for (const appendRow of rowsByDate.get(oneDate)) appendRow(cardElement)
  }
  const shownCard = shownDate && listElement.querySelector('[data-entries-date="' + shownDate + '"]')
  if (shownCard) parentElement.scrollTop += shownCard.getBoundingClientRect().top - parentElement.getBoundingClientRect().top
}
