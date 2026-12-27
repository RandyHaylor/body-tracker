// Changing or deleting a topic entry, on the same form as a new one
// (renderTopicEntryForm). What can be added comes from the topic as it was when
// the entry was made (entry.topicDefinitionJson). If that can't be read, the
// symptoms keep their values and only the times can be changed. Asks before
// changing and deleting, as in version 1.
//
// Signature: renderEntryEditOverlay(rootElement, applicationState, eventCallbacks).
//   applicationState: { entry: UserEntry, deviceSpecificSettings?: for the temperature unit }
//   eventCallbacks: {
//     onEntryEditCompleted?: (updatedEntry) => void,
//     onEntryDeleted?: (entry) => void,
//     onCancelled?: () => void
//   }

import { buildReadableTopicColor } from '../../../options/buildReadableTopicColor.js'
import { readTemperatureUnit } from '../../../temperature/readTemperatureUnit.js'
import { clampAutoEndMinutes } from '../../../topics/clampAutoEndMinutes.js'
import { renderConfirmationOverlay } from '../../widgets/confirmationOverlay/renderConfirmationOverlay.js'
import { renderTopicEntryForm } from '../../widgets/topicEntryForm/renderTopicEntryForm.js'

function parseTopicTemplate(topicDefinitionJson) {
  try {
    return JSON.parse(topicDefinitionJson) || {}
  } catch {
    return {}
  }
}

function formatEntryDateTime(isoTimestampString) {
  return new Date(isoTimestampString).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

export function renderEntryEditOverlay(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-entry-edit-overlay-shell')
  const editedEntry = applicationState.entry
  const topicTemplate = parseTopicTemplate(editedEntry.topicDefinitionJson)

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const contentElement = appendElement(rootElement, 'div', 'bt-entry-edit-overlay-content')
  const headerElement = appendElement(contentElement, 'div', 'bt-entry-edit-overlay-header')
  appendElement(headerElement, 'p', 'bt-entry-edit-overlay-section-label', 'EDIT ENTRY')
  const topicNameHeading = appendElement(headerElement, 'h2', 'bt-entry-edit-overlay-topic-name', String(editedEntry.topicName).toUpperCase())
  if (editedEntry.topicColor) {
    const readableColor = buildReadableTopicColor(editedEntry.topicColor)
    topicNameHeading.classList.add('bt-topic-colored-text')
    topicNameHeading.style.setProperty('--topic-color', readableColor)
    contentElement.style.setProperty('--bt-entry-topic-color', readableColor)
  }

  const { readEntryFields, cleanupTopicEntryForm } = renderTopicEntryForm(appendElement(contentElement, 'div', 'bt-topic-entry-form'), {
    entry: { timestamp: editedEntry.timestamp, until: editedEntry.until, details: editedEntry.details || [] },
    detailTemplates: Array.isArray(topicTemplate.children) ? topicTemplate.children : [],
    canHaveRange: Boolean(topicTemplate.eventWithDuration) || editedEntry.until !== undefined,
    autoEndMinutes: clampAutoEndMinutes(editedEntry.autoEndMinutes ?? topicTemplate.autoEndMinutes),
    temperatureUnit: readTemperatureUnit(applicationState.deviceSpecificSettings)
  }, { questionElement: rootElement })

  function askThenContinue(confirmationOptions, continueAfterYes) {
    const removeQuestion = renderConfirmationOverlay(rootElement, confirmationOptions, {
      onConfirmed() {
        removeQuestion()
        continueAfterYes()
      },
      onCancelled() { removeQuestion() }
    })
  }

  const actionButtonsContainer = appendElement(contentElement, 'div', 'bt-entry-edit-overlay-action-buttons bt-fixed-bottom-action-bar')
  const actionRowElement = appendElement(actionButtonsContainer, 'div', 'bt-entry-edit-overlay-action-row')
  appendElement(actionRowElement, 'button', 'bt-entry-edit-overlay-delete-button', 'Delete').addEventListener('click', function askBeforeDeleting() {
    askThenContinue({ message: 'Are you sure you want to delete this entry permanently?' }, function deleteEntry() {
      if (eventCallbacks && typeof eventCallbacks.onEntryDeleted === 'function') eventCallbacks.onEntryDeleted(editedEntry)
    })
  })
  appendElement(actionRowElement, 'button', 'bt-entry-edit-overlay-update-button', 'Update').addEventListener('click', function askBeforeChanging() {
    const entryFields = readEntryFields()
    if (!entryFields) return
    // Without a time range there is no end and no auto-end.
    const { until: formerEnd, autoEndMinutes: formerAutoEnd, ...otherFields } = editedEntry
    askThenContinue({
      message: 'Are you sure you want to change this entry dated ' + formatEntryDateTime(editedEntry.timestamp) + '?', positive: true
    }, function changeEntry() {
      if (eventCallbacks && typeof eventCallbacks.onEntryEditCompleted === 'function') eventCallbacks.onEntryEditCompleted({ ...otherFields, ...entryFields })
    })
  })
  appendElement(actionButtonsContainer, 'button', 'bt-entry-edit-overlay-back-button bt-themed-back-button', 'Back').addEventListener('click', function leaveEntry() {
    if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') eventCallbacks.onCancelled()
  })

  return function cleanupEntryEditOverlay() {
    cleanupTopicEntryForm()
    rootElement.classList.remove('bt-entry-edit-overlay-shell')
    rootElement.replaceChildren()
  }
}
