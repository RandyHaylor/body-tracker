// New entry for a topic: the topic's name, the form for its time and symptoms
// (renderTopicEntryForm), Cancel and Save Entry. The entry keeps the topic as it
// is now (topicDefinitionJson), so it can be read and changed later even if the
// topic is removed.
//
// Signature: renderEntryCreationScreen(rootElement, applicationState, eventCallbacks).
//   applicationState: {
//     topic: TrackedPropertyDefinition,
//     details: TrackedPropertyDefinition[],
//     allTopics: TrackedPropertyDefinition[],
//     deviceSpecificSettings?: for the temperature unit
//   }
//   eventCallbacks: {
//     onEntrySaveCompleted?: (savedEntry) => void,
//     onCancelled?: () => void
//   }

import { buildReadableTopicColor } from '../../../options/buildReadableTopicColor.js'
import { readTemperatureUnit } from '../../../temperature/readTemperatureUnit.js'
import { clampAutoEndMinutes } from '../../../topics/clampAutoEndMinutes.js'
import { unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate } from '../../../topics/unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate.js'
import { readCurrentMinute } from '../../widgets/dateAndTimeEntry/readCurrentMinute.js'
import { renderTopicEntryForm } from '../../widgets/topicEntryForm/renderTopicEntryForm.js'

const FALLBACK_TOPIC_COLOR_HEX = '#764ba2'

export function renderEntryCreationScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-entry-creation-screen-shell')
  const { topic: selectedTopic, details: detailDefinitions = [], allTopics = [] } = applicationState
  const canHaveRange = Boolean(selectedTopic.eventWithDuration)

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const screenContainer = appendElement(rootElement, 'div', 'bt-entry-creation-screen-container')
  if (selectedTopic.color?.hex) screenContainer.style.setProperty('--bt-entry-topic-color', buildReadableTopicColor(selectedTopic.color.hex))
  const headerContainer = appendElement(screenContainer, 'div', 'bt-entry-creation-screen-header')
  appendElement(headerContainer, 'p', 'bt-entry-creation-screen-section-label', 'NEW ENTRY')
  appendElement(headerContainer, 'h2', 'bt-entry-creation-screen-topic-name', String(selectedTopic.name).toUpperCase())

  const formElement = appendElement(screenContainer, 'div', 'bt-topic-entry-form')
  const { readEntryFields, cleanupTopicEntryForm } = renderTopicEntryForm(formElement, {
    entry: { timestamp: readCurrentMinute(), until: canHaveRange ? null : undefined, details: [] },
    detailTemplates: detailDefinitions,
    canHaveRange,
    autoEndMinutes: clampAutoEndMinutes(selectedTopic.autoEndMinutes),
    temperatureUnit: readTemperatureUnit(applicationState.deviceSpecificSettings)
  }, { questionElement: rootElement })

  const actionBar = appendElement(screenContainer, 'div', 'bt-entry-creation-screen-action-buttons bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-entry-creation-screen-cancel-button bt-themed-back-button', 'Cancel')
    .addEventListener('click', function cancelEntry() {
      if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') eventCallbacks.onCancelled()
    })
  appendElement(actionBar, 'button', 'bt-entry-creation-screen-save-button', 'Save Entry')
    .addEventListener('click', function saveUnlessThereIsProblem() {
      const entryFields = readEntryFields()
      if (!entryFields || !eventCallbacks || typeof eventCallbacks.onEntrySaveCompleted !== 'function') return
      eventCallbacks.onEntrySaveCompleted({
        topicName: selectedTopic.name,
        topicColor: selectedTopic.color?.hex || FALLBACK_TOPIC_COLOR_HEX,
        topicDefinitionJson: JSON.stringify(unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate(selectedTopic.id, allTopics)),
        ...entryFields
      })
    })

  return function cleanupEntryCreationScreen() {
    cleanupTopicEntryForm()
    rootElement.classList.remove('bt-entry-creation-screen-shell')
    rootElement.replaceChildren()
  }
}
