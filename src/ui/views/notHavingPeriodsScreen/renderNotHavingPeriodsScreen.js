// "Not having periods": from when, and until when; the end can stay empty (user,
// 2026-12-27). A screen of its own, because on New symptoms everything has the
// same time. No native inputs.
//
// Signature: renderNotHavingPeriodsScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { editedEntry?, otherRecords: [{ when, until|null }], which it can
//                       not overlap, startOnDate? (else now), endBeforeDate? }
//   eventCallbacks:   { onSaveRequested({ when, until|null }), onDeleteRequested(), onCancelled() }

import notHavingPeriods from '../../../policy/notHavingPeriods.json' with { type: 'json' }
import { readStartOfDayAsIsoTimestamp } from '../../../cycles/readStartOfDayAsIsoTimestamp.js'
import { prependSmallMoon } from '../../widgets/cycleWordmark/prependSmallMoon.js'
import { renderConfirmationOverlay } from '../../widgets/confirmationOverlay/renderConfirmationOverlay.js'
import { renderDateAndTimeEntry } from '../../widgets/dateAndTimeEntry/renderDateAndTimeEntry.js'

const OVERLAP_TEXT = 'You already have one for some of these days.'

const readMilliseconds = (isoTimestamp) => (isoTimestamp ? new Date(isoTimestamp).getTime() : Infinity)

export function renderNotHavingPeriodsScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const { editedEntry, otherRecords, startOnDate, endBeforeDate } = applicationState
  rootElement.replaceChildren()
  rootElement.classList.add('bt-cycle-symptom-entry-shell')

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  let chosenTimes = editedEntry ? { startedAt: editedEntry.when, endedAt: editedEntry.until } : {
    startedAt: startOnDate ? readStartOfDayAsIsoTimestamp(startOnDate) : null,
    endedAt: endBeforeDate ? readStartOfDayAsIsoTimestamp(endBeforeDate) : null
  }

  const contentElement = appendElement(rootElement, 'div', 'bt-cycle-symptom-entry-container')
  prependSmallMoon(appendElement(contentElement, 'h2', 'bt-cycle-symptom-entry-heading', notHavingPeriods.label))
  const timeCard = appendElement(contentElement, 'div', 'bt-cycle-symptom-entry-card')
  const timeEntry = renderDateAndTimeEntry(timeCard, {
    times: chosenTimes, canHaveRange: false, endCanBeEmpty: true, rangeNotes: null, popOverParentElement: rootElement
  }, {
    onTimesChanged(changedTimes) {
      chosenTimes = changedTimes
      messageElement.textContent = ''
    }
  })
  const messageElement = appendElement(contentElement, 'p', 'bt-not-having-periods-message', '')
  messageElement.setAttribute('role', 'status')
  appendElement(contentElement, 'p', 'bt-cycle-overview-note', 'No periods are estimated in this time. You can leave the end empty and set it later.')

  const actionBar = appendElement(rootElement, 'div', 'bt-cycle-symptom-entry-action-bar bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-cycle-symptom-entry-cancel-button bt-themed-back-button', 'Cancel')
    .addEventListener('click', () => eventCallbacks.onCancelled())
  if (editedEntry) {
    actionBar.classList.add('bt-cycle-symptom-entry-action-bar--editing')
    appendElement(actionBar, 'button', 'bt-cycle-symptom-entry-delete-button', 'Delete').addEventListener('click', function askBeforeDeleting() {
      const removeOverlay = renderConfirmationOverlay(rootElement, { message: 'Delete this “' + notHavingPeriods.label + '” entry?' }, {
        onConfirmed() { removeOverlay(); eventCallbacks.onDeleteRequested() },
        onCancelled() { removeOverlay() }
      })
    })
  }
  appendElement(actionBar, 'button', 'bt-cycle-symptom-entry-save-button', 'Save').addEventListener('click', function saveUnlessThereIsProblem() {
    // What is wrong with the times is said beside them.
    if (timeEntry.settleTimes()) return
    const when = chosenTimes.startedAt || new Date().toISOString()
    const until = chosenTimes.endedAt || null
    const overlapsAnother = otherRecords.some((oneRecord) => readMilliseconds(when) < readMilliseconds(oneRecord.until)
      && readMilliseconds(oneRecord.when) < readMilliseconds(until))
    if (overlapsAnother) {
      messageElement.textContent = OVERLAP_TEXT
      if (typeof messageElement.scrollIntoView === 'function') messageElement.scrollIntoView({ block: 'nearest' })
      return
    }
    eventCallbacks.onSaveRequested({ when, until })
  })

  return function cleanupNotHavingPeriodsScreen() {
    rootElement.classList.remove('bt-cycle-symptom-entry-shell')
    rootElement.replaceChildren()
  }
}
