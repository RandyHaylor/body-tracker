// Renders the Entry Edit overlay. Mirrors v1 EntryEditOverlay.vue: shows
// EDIT ENTRY heading, topic name, formatted timestamp, optional duration-state
// display, and editable detail fields. Which fields render is derived by
// parsing entry.topicDefinitionJson (snapshot taken at entry creation), so
// edits respect the original topic shape even if the live topic definition
// has since changed. Falls back to NOT rendering a field if JSON parse fails.
//
// Signature: renderEntryEditOverlay(rootElement, applicationState, eventCallbacks).
//   applicationState: { entry: UserEntry, deviceSpecificSettings?: for the temperature unit }
//   eventCallbacks: {
//     onEntryEditCompleted?: (updatedEntry) => void,
//     onEntryDeleted?: (entry) => void,
//     onCancelled?: () => void
//   }

import { convertTemperature } from '../../../temperature/convertTemperature.js'
import { describeTemperatureProblem } from '../../../temperature/describeTemperatureProblem.js'
import { readTemperatureUnit } from '../../../temperature/readTemperatureUnit.js'
import { renderTemperaturePad } from '../../widgets/temperaturePad/renderTemperaturePad.js'
import { renderConfirmationOverlay } from '../../widgets/confirmationOverlay/renderConfirmationOverlay.js'
import { renderNumericDial } from '../../widgets/numericDial/renderNumericDial.js'
import { renderSecureKeyboardForFields } from '../../../secureInput/renderSecureKeyboardForFields.js'
import { renderSecureVisibleTextField } from '../../../secureInput/renderSecureVisibleTextField.js'

const SECTION_LABEL_TEXT = 'EDIT ENTRY'
const DURATION_STATE_LABEL_TEXT = 'Duration state:'
const TEXT_FIELD_LABEL_TEXT = 'Text'
const UPDATE_BUTTON_LABEL_TEXT = 'Update'
const DELETE_BUTTON_LABEL_TEXT = 'Delete'
const BACK_BUTTON_LABEL_TEXT = 'Back'

export function renderEntryEditOverlay(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-entry-edit-overlay-shell')

  const editingEntry = applicationState.entry
  const temperatureUnit = readTemperatureUnit(applicationState.deviceSpecificSettings)

  let parsedTopicTemplate = null
  try {
    parsedTopicTemplate = JSON.parse(editingEntry.topicDefinitionJson)
  } catch (parseError) {
    void parseError
    parsedTopicTemplate = null
  }

  function lookupChildTemplateByDetailName(detailName) {
    if (!parsedTopicTemplate || !Array.isArray(parsedTopicTemplate.children)) return null
    return parsedTopicTemplate.children.find((childTemplate) => childTemplate?.name === detailName) || null
  }
  function isNumericFieldEnabledForDetailName(detailName) {
    const childTemplate = lookupChildTemplateByDetailName(detailName)
    return Boolean(childTemplate?.enabledFields?.numeric?.enabled)
  }
  function isTextFieldEnabledForDetailName(detailName) {
    const childTemplate = lookupChildTemplateByDetailName(detailName)
    return Boolean(childTemplate?.enabledFields?.text?.enabled)
  }

  const overlayBackdropElement = ownerDocument.createElement('div')
  overlayBackdropElement.className = 'bt-entry-edit-overlay-backdrop'
  rootElement.appendChild(overlayBackdropElement)

  const overlayContentElement = ownerDocument.createElement('div')
  overlayContentElement.className = 'bt-entry-edit-overlay-content'
  rootElement.appendChild(overlayContentElement)

  const headerElement = ownerDocument.createElement('div')
  headerElement.className = 'bt-entry-edit-overlay-header'
  overlayContentElement.appendChild(headerElement)

  const sectionLabelElement = ownerDocument.createElement('p')
  sectionLabelElement.className = 'bt-entry-edit-overlay-section-label'
  sectionLabelElement.textContent = SECTION_LABEL_TEXT
  headerElement.appendChild(sectionLabelElement)

  const topicNameHeading = ownerDocument.createElement('h2')
  topicNameHeading.className = 'bt-entry-edit-overlay-topic-name'
  topicNameHeading.textContent = String(editingEntry.topicName).toUpperCase()
  if (editingEntry.topicColor) topicNameHeading.style.color = editingEntry.topicColor
  headerElement.appendChild(topicNameHeading)

  const formattedTimestampElement = ownerDocument.createElement('p')
  formattedTimestampElement.className = 'bt-entry-edit-overlay-date'
  formattedTimestampElement.textContent = formatEntryDateTime(editingEntry.timestamp) + (editingEntry.until ? ' – ' + formatEntryDateTime(editingEntry.until) : '')
  headerElement.appendChild(formattedTimestampElement)

  if (editingEntry.durationState) {
    const durationStateRow = ownerDocument.createElement('div')
    durationStateRow.className = 'bt-entry-edit-overlay-duration-state'
    const durationStateLabelSpan = ownerDocument.createElement('span')
    durationStateLabelSpan.className = 'bt-entry-edit-overlay-duration-state-label'
    durationStateLabelSpan.textContent = DURATION_STATE_LABEL_TEXT
    durationStateRow.appendChild(durationStateLabelSpan)
    const durationStateValueSpan = ownerDocument.createElement('span')
    durationStateValueSpan.className = 'bt-entry-edit-overlay-duration-state-value'
    durationStateValueSpan.textContent = editingEntry.durationState
    durationStateRow.appendChild(durationStateValueSpan)
    overlayContentElement.appendChild(durationStateRow)
  }

  const fieldsContainer = ownerDocument.createElement('div')
  fieldsContainer.className = 'bt-entry-edit-overlay-fields'
  overlayContentElement.appendChild(fieldsContainer)

  const editedDetailValueState = (editingEntry.details || []).map((detailRecord) => ({
    detailName: detailRecord.detailName,
    numericValue: detailRecord.numericValue,
    unit: detailRecord.unit,
    textValue: detailRecord.textValue,
    readBufferedTextValue: () => detailRecord.textValue
  }))
  const perDetailCleanupCallbacks = []
  const secureTextFields = []

  for (let detailIndex = 0; detailIndex < editedDetailValueState.length; detailIndex++) {
    const stateForDetail = editedDetailValueState[detailIndex]
    const detailContainer = ownerDocument.createElement('div')
    detailContainer.className = 'bt-entry-edit-overlay-detail'
    fieldsContainer.appendChild(detailContainer)

    const detailNameLabel = ownerDocument.createElement('p')
    detailNameLabel.className = 'bt-entry-edit-overlay-detail-name'
    detailNameLabel.textContent = stateForDetail.detailName
    detailContainer.appendChild(detailNameLabel)

    if (stateForDetail.unit) {
      perDetailCleanupCallbacks.push(renderTemperaturePad(detailContainer, {
        enteredText: String(convertTemperature(stateForDetail.numericValue, stateForDetail.unit, temperatureUnit)), unit: temperatureUnit
      }, {
        onTextChanged(enteredText) {
          Object.assign(stateForDetail, { changedText: enteredText, numericValue: Number(enteredText), unit: temperatureUnit })
          problemElement.textContent = ''
        }
      }))
    } else if (isNumericFieldEnabledForDetailName(stateForDetail.detailName)) {
      const numericDialHost = ownerDocument.createElement('div')
      numericDialHost.className = 'bt-entry-edit-overlay-numeric-dial-host'
      detailContainer.appendChild(numericDialHost)
      const cleanupNumericDial = renderNumericDial(
        numericDialHost,
        { selectedNumericValue: stateForDetail.numericValue },
        {
          onValueSelected: (chosenNumericValue) => {
            stateForDetail.numericValue = chosenNumericValue
          }
        }
      )
      perDetailCleanupCallbacks.push(cleanupNumericDial)
    }

    if (isTextFieldEnabledForDetailName(stateForDetail.detailName)) {
      const textFieldGroup = ownerDocument.createElement('div')
      textFieldGroup.className = 'bt-entry-edit-overlay-text-field-group'
      detailContainer.appendChild(textFieldGroup)

      const textFieldLabel = ownerDocument.createElement('div')
      textFieldLabel.className = 'bt-entry-edit-overlay-text-field-label'
      textFieldLabel.textContent = TEXT_FIELD_LABEL_TEXT
      textFieldGroup.appendChild(textFieldLabel)

      const textFieldHostElement = ownerDocument.createElement('div')
      textFieldHostElement.className = 'bt-entry-edit-overlay-text-field-host'
      textFieldGroup.appendChild(textFieldHostElement)
      const secureTextFieldInstance = renderSecureVisibleTextField(textFieldHostElement, {})
      secureTextFields.push(secureTextFieldInstance)
      // Pre-fill buffered content character by character.
      const initialTextValue = String(stateForDetail.textValue || '')
      for (const singleCharacter of initialTextValue) {
        secureTextFieldInstance.fieldRegistration.appendCharacter(singleCharacter)
      }
      stateForDetail.readBufferedTextValue = () => secureTextFieldInstance.readBufferedContent()
      perDetailCleanupCallbacks.push(() => secureTextFieldInstance.destroy())
    }
  }

  const problemElement = ownerDocument.createElement('p')
  problemElement.className = 'bt-temperature-pad-problem'
  problemElement.setAttribute('role', 'status')
  fieldsContainer.appendChild(problemElement)

  const actionButtonsContainer = ownerDocument.createElement('div')
  actionButtonsContainer.className = 'bt-entry-edit-overlay-action-buttons bt-fixed-bottom-action-bar'
  overlayContentElement.appendChild(actionButtonsContainer)

  const actionRowElement = ownerDocument.createElement('div')
  actionRowElement.className = 'bt-entry-edit-overlay-action-row'
  actionButtonsContainer.appendChild(actionRowElement)

  const deleteButton = ownerDocument.createElement('button')
  deleteButton.type = 'button'
  deleteButton.className = 'bt-entry-edit-overlay-delete-button'
  deleteButton.textContent = DELETE_BUTTON_LABEL_TEXT
  actionRowElement.appendChild(deleteButton)

  const updateButton = ownerDocument.createElement('button')
  updateButton.type = 'button'
  updateButton.className = 'bt-entry-edit-overlay-update-button'
  updateButton.textContent = UPDATE_BUTTON_LABEL_TEXT
  actionRowElement.appendChild(updateButton)

  const backButton = ownerDocument.createElement('button')
  backButton.type = 'button'
  backButton.className = 'bt-entry-edit-overlay-back-button bt-themed-back-button'
  backButton.textContent = BACK_BUTTON_LABEL_TEXT
  actionButtonsContainer.appendChild(backButton)

  if (secureTextFields.length > 0) perDetailCleanupCallbacks.push(renderSecureKeyboardForFields(rootElement, secureTextFields))

  function askThenContinue(confirmationOptions, continueAfterYes) {
    const removeQuestion = renderConfirmationOverlay(rootElement, confirmationOptions, {
      onConfirmed() {
        removeQuestion()
        continueAfterYes()
      },
      onCancelled() { removeQuestion() }
    })
  }
  function handleDeleteButtonClick() {
    askThenContinue({ message: 'Are you sure you want to delete this entry permanently?' }, function deleteEntry() {
      if (eventCallbacks && typeof eventCallbacks.onEntryDeleted === 'function') eventCallbacks.onEntryDeleted(editingEntry)
    })
  }
  function handleUpdateButtonClick() {
    const problemText = editedDetailValueState
      .filter((oneState) => oneState.changedText !== undefined)
      .map((oneState) => describeTemperatureProblem(oneState.changedText, temperatureUnit)).find(Boolean)
    if (problemText) {
      problemElement.textContent = problemText
      return
    }
    const updatedEntry = {
      ...editingEntry,
      details: editedDetailValueState.map((stateForDetail) => ({
        detailName: stateForDetail.detailName,
        numericValue: stateForDetail.numericValue,
        ...(stateForDetail.unit ? { unit: stateForDetail.unit } : {}),
        textValue: stateForDetail.readBufferedTextValue()
      }))
    }
    askThenContinue({
      message: 'Are you sure you want to change this entry dated ' + formatEntryDateTime(editingEntry.timestamp) + '?', positive: true
    }, function changeEntry() {
      if (eventCallbacks && typeof eventCallbacks.onEntryEditCompleted === 'function') eventCallbacks.onEntryEditCompleted(updatedEntry)
    })
  }
  function handleBackButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
      eventCallbacks.onCancelled()
    }
  }
  deleteButton.addEventListener('click', handleDeleteButtonClick)
  updateButton.addEventListener('click', handleUpdateButtonClick)
  backButton.addEventListener('click', handleBackButtonClick)

  function formatEntryDateTime(isoTimestampString) {
    const dateInstance = new Date(isoTimestampString)
    return dateInstance.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    })
  }

  return function cleanupEntryEditOverlay() {
    deleteButton.removeEventListener('click', handleDeleteButtonClick)
    updateButton.removeEventListener('click', handleUpdateButtonClick)
    backButton.removeEventListener('click', handleBackButtonClick)
    for (const cleanupCallback of perDetailCleanupCallbacks) {
      try { cleanupCallback() } catch (perDetailCleanupError) { void perDetailCleanupError }
    }
    rootElement.classList.remove('bt-entry-edit-overlay-shell')
    rootElement.replaceChildren()
  }
}
