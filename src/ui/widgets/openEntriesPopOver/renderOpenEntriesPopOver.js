// Over the home screen, when a topic is tapped that has entries without an end: a
// new entry, or the list of the active ones. Tapping one changes it. ✕ hides it
// from the list, the trash deletes it; both ask first (user, 2026-12-27).
//
// Signature: renderOpenEntriesPopOver(rootElement, { topic, openEntries (see
//              listOpenEntriesOfTopic), temperatureUnit }, eventCallbacks)
//   eventCallbacks: { onNewRequested(), onEntryRequested(entry), onHideRequested(entry),
//                     onDeleteRequested(entry) }
// Closes itself on Cancel. Returns a function that removes it.

import { buildReadableTopicColor } from '../../../options/buildReadableTopicColor.js'
import { readTopicEntryTimes } from '../../../topics/readTopicEntryTimes.js'
import { describeAutomaticEnd } from '../../formatting/describeAutomaticEnd.js'
import { describeMissingEnd } from '../../formatting/describeMissingEnd.js'
import { describeNumbersOfDetails } from '../../formatting/describeNumbersOfDetails.js'
import { formatDateAndTime } from '../../formatting/formatDateAndTime.js'
import { renderConfirmationOverlay } from '../confirmationOverlay/renderConfirmationOverlay.js'

const TRASH_ICON_SVG_MARKUP = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>'

export function renderOpenEntriesPopOver(rootElement, { topic, openEntries, temperatureUnit }, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const popOverElement = appendElement(rootElement, 'div', 'bt-open-entries bt-pop-up')
  const removePopOver = () => popOverElement.remove()
  popOverElement.addEventListener('click', function closeOnTapOutside(clickEvent) {
    if (clickEvent.target === popOverElement) removePopOver()
  })
  const cardElement = appendElement(popOverElement, 'div', 'bt-open-entries-card bt-pop-up-card')
  cardElement.setAttribute('role', 'dialog')
  cardElement.setAttribute('aria-modal', 'true')
  cardElement.setAttribute('aria-label', topic.name)
  if (topic.color?.hex) cardElement.style.setProperty('--bt-entry-topic-color', buildReadableTopicColor(topic.color.hex))
  appendElement(cardElement, 'h2', 'bt-open-entries-title', topic.name)
  appendElement(cardElement, 'button', 'bt-open-entries-new-button', '+ New entry').addEventListener('click', () => eventCallbacks.onNewRequested())

  function askThenContinue(questionText, continueAfterYes) {
    const removeQuestion = renderConfirmationOverlay(rootElement, { message: questionText }, {
      onConfirmed() {
        removeQuestion()
        continueAfterYes()
      },
      onCancelled() { removeQuestion() }
    })
  }

  const boxElement = appendElement(cardElement, 'section', 'bt-open-entries-box')
  appendElement(boxElement, 'h3', 'bt-open-entries-heading', 'ACTIVE ENTRIES')
  appendElement(boxElement, 'p', 'bt-open-entries-note', 'Tap an entry to update it or set its end.')
  const listElement = appendElement(boxElement, 'div', 'bt-open-entries-list bt-scrolling-content')
  listElement.setAttribute('role', 'list')
  for (const oneEntry of openEntries) {
    const startText = formatDateAndTime(oneEntry.timestamp)
    const rowElement = appendElement(listElement, 'div', 'bt-open-entries-row')
    rowElement.setAttribute('role', 'listitem')
    const openButton = appendElement(rowElement, 'button', 'bt-open-entries-open-button')
    appendElement(openButton, 'span', 'bt-open-entries-start', startText + describeMissingEnd())
    const entryTimes = readTopicEntryTimes(oneEntry)
    if (entryTimes.endIsAutomatic) appendElement(openButton, 'span', 'bt-open-entries-automatic-end', describeAutomaticEnd(oneEntry.autoEndMinutes))
    const details = [...entryTimes.details].sort((leftDetail, rightDetail) => new Date(leftDetail.startedAt) - new Date(rightDetail.startedAt))
    const numbersText = describeNumbersOfDetails(oneEntry.topicName, details, temperatureUnit)
    if (numbersText) appendElement(openButton, 'span', 'bt-open-entries-numbers', numbersText)
    openButton.addEventListener('click', () => eventCallbacks.onEntryRequested(oneEntry))

    const hideButton = appendElement(rowElement, 'button', 'bt-open-entries-icon-button', '✕')
    hideButton.setAttribute('aria-label', 'Hide the one started ' + startText)
    hideButton.addEventListener('click', () => askThenContinue(
      'Hide this ' + topic.name + ' entry from the list? It stays in My Entries.', () => eventCallbacks.onHideRequested(oneEntry)
    ))
    const deleteButton = appendElement(rowElement, 'button', 'bt-open-entries-icon-button')
    deleteButton.setAttribute('aria-label', 'Delete the one started ' + startText)
    deleteButton.innerHTML = TRASH_ICON_SVG_MARKUP
    deleteButton.addEventListener('click', () => askThenContinue(
      'Permanently delete this ' + topic.name + ' entry from ' + startText + '? The topic itself stays.', () => eventCallbacks.onDeleteRequested(oneEntry)
    ))
  }
  const legendElement = appendElement(boxElement, 'p', 'bt-open-entries-legend')
  appendElement(legendElement, 'span', 'bt-open-entries-legend-icon', '✕')
  legendElement.append('Hide')
  appendElement(legendElement, 'span', 'bt-open-entries-legend-icon').innerHTML = TRASH_ICON_SVG_MARKUP
  legendElement.append('Delete')
  const actionBar = appendElement(cardElement, 'div', 'bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-open-entries-cancel-button bt-themed-back-button', 'Cancel').addEventListener('click', removePopOver)
  return removePopOver
}
