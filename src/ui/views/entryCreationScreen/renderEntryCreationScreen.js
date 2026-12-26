// Renders the new-entry creation form for a selected topic. Mirrors v1
// EntryCreation.vue: topic name heading, optional Start/Update/End duration
// buttons (when topic.eventWithDuration), per-detail NumericDial and/or
// secure-visible text field, Cancel and Save Entry buttons. Saving emits a
// UserEntry that embeds the unflattened topic-template snapshot via
// topicDefinitionJson, so the entry remains interpretable even after the
// underlying topic definition changes.
//
// Signature: renderEntryCreationScreen(rootElement, applicationState, eventCallbacks).
//   applicationState: {
//     topic: TrackedPropertyDefinition,
//     details: TrackedPropertyDefinition[],
//     allTopics: TrackedPropertyDefinition[],
//     userEntries?: UserEntry[],
//     deviceSpecificSettings?: for the temperature unit
//   }
//   eventCallbacks: {
//     onEntrySaveCompleted?: (savedEntry) => void,
//     onCancelled?: () => void
//   }

import { describeTemperatureProblem } from '../../../temperature/describeTemperatureProblem.js'
import { readTemperatureUnit } from '../../../temperature/readTemperatureUnit.js'
import { renderTemperaturePad } from '../../widgets/temperaturePad/renderTemperaturePad.js'
import { renderNumericDial } from '../../widgets/numericDial/renderNumericDial.js'
import { renderSecureKeyboardForFields } from '../../../secureInput/renderSecureKeyboardForFields.js'
import { renderSecureVisibleTextField } from '../../../secureInput/renderSecureVisibleTextField.js'
import { findLastTopicDurationStateForTopicName } from '../../../topics/findLastTopicDurationStateForTopicName.js'
import { unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate } from '../../../topics/unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate.js'

const SECTION_LABEL_TEXT = 'NEW ENTRY'
const CANCEL_BUTTON_LABEL_TEXT = 'Cancel'
const SAVE_BUTTON_LABEL_TEXT = 'Save Entry'
const TEXT_FIELD_LABEL_TEXT = 'Text'
const DURATION_BUTTON_START_LABEL_TEXT = 'Start'
const DURATION_BUTTON_UPDATE_LABEL_TEXT = 'Update'
const DURATION_BUTTON_END_LABEL_TEXT = 'End'
const DURATION_WARNING_NO_START_TEXT = 'Warning: no start entry was found for this topic with duration.'
const DURATION_WARNING_LAST_WAS_START_TEXT = 'Warning: the last entry for this topic indicated a start.'
const FALLBACK_TOPIC_COLOR_HEX = '#764ba2'

export function renderEntryCreationScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-entry-creation-screen-shell')

  const selectedTopic = applicationState.topic
  const detailDefinitionList = Array.isArray(applicationState.details) ? applicationState.details : []
  const allTopicDefinitions = Array.isArray(applicationState.allTopics) ? applicationState.allTopics : []
  const temperatureUnit = readTemperatureUnit(applicationState.deviceSpecificSettings)
  const previousUserEntries = Array.isArray(applicationState.userEntries) ? applicationState.userEntries : []

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-entry-creation-screen-container'
  if (selectedTopic.color?.hex) {
    screenContainer.style.setProperty('--bt-entry-topic-color', selectedTopic.color.hex)
  }
  rootElement.appendChild(screenContainer)

  const headerContainer = ownerDocument.createElement('div')
  headerContainer.className = 'bt-entry-creation-screen-header'
  screenContainer.appendChild(headerContainer)

  const sectionLabel = ownerDocument.createElement('p')
  sectionLabel.className = 'bt-entry-creation-screen-section-label'
  sectionLabel.textContent = SECTION_LABEL_TEXT
  headerContainer.appendChild(sectionLabel)

  const topicNameHeading = ownerDocument.createElement('h2')
  topicNameHeading.className = 'bt-entry-creation-screen-topic-name'
  topicNameHeading.textContent = String(selectedTopic.name).toUpperCase()
  headerContainer.appendChild(topicNameHeading)

  const warningMessageElement = ownerDocument.createElement('p')
  warningMessageElement.className = 'bt-entry-creation-screen-duration-warning'
  warningMessageElement.style.display = 'none'
  screenContainer.appendChild(warningMessageElement)

  let selectedDurationStateValue = null
  const durationButtonRegistryByState = {}
  if (selectedTopic.eventWithDuration) {
    const lastDurationState = findLastTopicDurationStateForTopicName(selectedTopic.name, previousUserEntries).state
    selectedDurationStateValue = lastDurationState === 'start' ? 'update' : 'start'

    const durationButtonsContainer = ownerDocument.createElement('div')
    durationButtonsContainer.className = 'bt-entry-creation-screen-duration-buttons'
    screenContainer.appendChild(durationButtonsContainer)

    function buildDurationButton(durationStateValue, labelText) {
      const buttonElement = ownerDocument.createElement('button')
      buttonElement.type = 'button'
      buttonElement.className =
        'bt-entry-creation-screen-duration-button bt-entry-creation-screen-duration-button-' + durationStateValue
      buttonElement.textContent = labelText
      buttonElement.addEventListener('click', () => handleDurationStateSelected(durationStateValue))
      durationButtonsContainer.appendChild(buttonElement)
      durationButtonRegistryByState[durationStateValue] = buttonElement
    }
    buildDurationButton('start', DURATION_BUTTON_START_LABEL_TEXT)
    buildDurationButton('update', DURATION_BUTTON_UPDATE_LABEL_TEXT)
    buildDurationButton('end', DURATION_BUTTON_END_LABEL_TEXT)
    refreshDurationButtonSelectionStyles()
  }

  function refreshDurationButtonSelectionStyles() {
    for (const [stateValue, buttonElement] of Object.entries(durationButtonRegistryByState)) {
      if (stateValue === selectedDurationStateValue) {
        buttonElement.classList.add('bt-entry-creation-screen-duration-button--selected')
      } else {
        buttonElement.classList.remove('bt-entry-creation-screen-duration-button--selected')
      }
    }
  }

  function handleDurationStateSelected(newDurationStateValue) {
    selectedDurationStateValue = newDurationStateValue
    refreshDurationButtonSelectionStyles()
    const lastDurationState = findLastTopicDurationStateForTopicName(selectedTopic.name, previousUserEntries).state
    let warningText = ''
    if ((lastDurationState === 'none' || lastDurationState === 'end') &&
        (newDurationStateValue === 'update' || newDurationStateValue === 'end')) {
      warningText = DURATION_WARNING_NO_START_TEXT
    } else if (lastDurationState === 'start' && newDurationStateValue === 'start') {
      warningText = DURATION_WARNING_LAST_WAS_START_TEXT
    }
    if (warningText) {
      warningMessageElement.textContent = warningText
      warningMessageElement.style.display = ''
    } else {
      warningMessageElement.textContent = ''
      warningMessageElement.style.display = 'none'
    }
  }

  const detailsListContainer = ownerDocument.createElement('div')
  detailsListContainer.className = 'bt-entry-creation-screen-fields'
  screenContainer.appendChild(detailsListContainer)

  const perDetailEntryValueState = {}
  const perDetailCleanupCallbacks = []
  const secureTextFields = []

  for (const detailDefinition of detailDefinitionList) {
    const numericIsEnabled = Boolean(detailDefinition.enabledFields?.numeric?.enabled)
    const textIsEnabled = Boolean(detailDefinition.enabledFields?.text?.enabled)
    const initialNumericValue = typeof detailDefinition.enabledFields?.numeric?.defaultValue === 'number'
      ? detailDefinition.enabledFields.numeric.defaultValue
      : 0
    const initialTextValue = typeof detailDefinition.enabledFields?.text?.defaultValue === 'string'
      ? detailDefinition.enabledFields.text.defaultValue
      : ''
    perDetailEntryValueState[detailDefinition.id] = {
      numericValue: initialNumericValue,
      textValue: initialTextValue,
      readBufferedTextValue: () => initialTextValue
    }

    const detailContainer = ownerDocument.createElement('div')
    detailContainer.className = 'bt-entry-creation-screen-detail'
    detailsListContainer.appendChild(detailContainer)

    const detailNameLabel = ownerDocument.createElement('p')
    detailNameLabel.className = 'bt-entry-creation-screen-detail-name'
    detailNameLabel.textContent = detailDefinition.name
    detailContainer.appendChild(detailNameLabel)

    if (numericIsEnabled && detailDefinition.enabledFields.numeric.isTemperature) {
      perDetailEntryValueState[detailDefinition.id].temperatureText = ''
      perDetailCleanupCallbacks.push(renderTemperaturePad(detailContainer, { enteredText: '', unit: temperatureUnit }, {
        onTextChanged(enteredText) {
          Object.assign(perDetailEntryValueState[detailDefinition.id], { temperatureText: enteredText, numericValue: Number(enteredText) })
          problemElement.textContent = ''
        }
      }))
    } else if (numericIsEnabled) {
      const numericDialHost = ownerDocument.createElement('div')
      numericDialHost.className = 'bt-entry-creation-screen-numeric-dial-host'
      detailContainer.appendChild(numericDialHost)
      const cleanupNumericDial = renderNumericDial(
        numericDialHost,
        { selectedNumericValue: initialNumericValue },
        {
          onValueSelected: (chosenNumericValue) => {
            perDetailEntryValueState[detailDefinition.id].numericValue = chosenNumericValue
          }
        }
      )
      perDetailCleanupCallbacks.push(cleanupNumericDial)
    }

    if (textIsEnabled) {
      const textFieldGroup = ownerDocument.createElement('div')
      textFieldGroup.className = 'bt-entry-creation-screen-text-field-group'
      detailContainer.appendChild(textFieldGroup)

      const textFieldLabelElement = ownerDocument.createElement('div')
      textFieldLabelElement.className = 'bt-entry-creation-screen-text-field-label'
      textFieldLabelElement.textContent = TEXT_FIELD_LABEL_TEXT
      textFieldGroup.appendChild(textFieldLabelElement)

      const textFieldHostElement = ownerDocument.createElement('div')
      textFieldHostElement.className = 'bt-entry-creation-screen-text-field-host'
      textFieldGroup.appendChild(textFieldHostElement)
      const secureTextFieldInstance = renderSecureVisibleTextField(textFieldHostElement, {})
      secureTextFields.push(secureTextFieldInstance)
      perDetailEntryValueState[detailDefinition.id].readBufferedTextValue =
        () => secureTextFieldInstance.readBufferedContent()
      perDetailCleanupCallbacks.push(() => secureTextFieldInstance.destroy())
    }
  }

  const problemElement = ownerDocument.createElement('p')
  problemElement.className = 'bt-temperature-pad-problem'
  problemElement.setAttribute('role', 'status')
  detailsListContainer.appendChild(problemElement)

  const actionButtonsContainer = ownerDocument.createElement('div')
  actionButtonsContainer.className = 'bt-entry-creation-screen-action-buttons bt-fixed-bottom-action-bar'
  screenContainer.appendChild(actionButtonsContainer)

  const cancelButton = ownerDocument.createElement('button')
  cancelButton.type = 'button'
  cancelButton.className = 'bt-entry-creation-screen-cancel-button bt-themed-back-button'
  cancelButton.textContent = CANCEL_BUTTON_LABEL_TEXT
  actionButtonsContainer.appendChild(cancelButton)

  const saveButton = ownerDocument.createElement('button')
  saveButton.type = 'button'
  saveButton.className = 'bt-entry-creation-screen-save-button'
  saveButton.textContent = SAVE_BUTTON_LABEL_TEXT
  actionButtonsContainer.appendChild(saveButton)

  if (secureTextFields.length > 0) perDetailCleanupCallbacks.push(renderSecureKeyboardForFields(rootElement, secureTextFields))

  function handleCancelButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
      eventCallbacks.onCancelled()
    }
  }
  cancelButton.addEventListener('click', handleCancelButtonClick)

  function handleSaveButtonClick() {
    const problemText = Object.values(perDetailEntryValueState)
      .filter((oneState) => oneState.temperatureText !== undefined)
      .map((oneState) => describeTemperatureProblem(oneState.temperatureText, temperatureUnit)).find(Boolean)
    if (problemText) {
      problemElement.textContent = problemText
      return
    }
    const builtUserEntry = buildUserEntryFromCurrentFormState()
    if (eventCallbacks && typeof eventCallbacks.onEntrySaveCompleted === 'function') {
      eventCallbacks.onEntrySaveCompleted(builtUserEntry)
    }
  }
  saveButton.addEventListener('click', handleSaveButtonClick)

  function buildUserEntryFromCurrentFormState() {
    const isoTimestampString = new Date().toISOString()
    let unflattenedTopicTemplate = null
    try {
      unflattenedTopicTemplate = unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate(
        selectedTopic.id,
        allTopicDefinitions
      )
    } catch (unflattenError) {
      void unflattenError
      unflattenedTopicTemplate = { name: selectedTopic.name, eventWithDuration: !!selectedTopic.eventWithDuration, enabledFields: selectedTopic.enabledFields, children: [] }
    }
    const builtEntry = {
      timestamp: isoTimestampString,
      topicName: selectedTopic.name,
      topicColor: selectedTopic.color?.hex || FALLBACK_TOPIC_COLOR_HEX,
      topicDefinitionJson: JSON.stringify(unflattenedTopicTemplate),
      details: detailDefinitionList.map((detailDefinition) => {
        const stateForThisDetail = perDetailEntryValueState[detailDefinition.id]
        return {
          detailName: detailDefinition.name,
          numericValue: stateForThisDetail?.numericValue ?? 0,
          ...(stateForThisDetail?.temperatureText === undefined ? {} : { unit: temperatureUnit }),
          textValue: stateForThisDetail?.readBufferedTextValue() ?? ''
        }
      })
    }
    if (selectedTopic.eventWithDuration) {
      builtEntry.durationState = selectedDurationStateValue
    }
    return builtEntry
  }

  return function cleanupEntryCreationScreen() {
    for (const cleanupCallback of perDetailCleanupCallbacks) {
      try { cleanupCallback() } catch (cleanupError) { void cleanupError }
    }
    cancelButton.removeEventListener('click', handleCancelButtonClick)
    saveButton.removeEventListener('click', handleSaveButtonClick)
    rootElement.classList.remove('bt-entry-creation-screen-shell')
    rootElement.replaceChildren()
  }
}
