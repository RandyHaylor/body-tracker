// Renders the reviewingTopic parent screen: secure name field, "Event has
// duration" checkbox, color button (opens picker), Cancel / Next. Mirrors v1.

import { renderSecureVisibleTextField } from '../../../secureInput/renderSecureVisibleTextField.js'

const PARENT_SCREEN_HEADER_TEXT = 'Set Up New Topic'
const TOPIC_NAME_LABEL_TEXT = 'Topic Name'
const DURATION_CHECKBOX_LABEL_TEXT = 'Event has duration'
const COLOR_BUTTON_LABEL_TEXT = 'Topic Color'
const CANCEL_BUTTON_LABEL_TEXT = 'Cancel'
const NEXT_BUTTON_LABEL_TEXT = 'Next'

export function buildReviewParentStageContent(ownerDocument, currentTemplate, stageEventHandlers) {
  const stageContainer = ownerDocument.createElement('div')
  stageContainer.className = 'bt-create-import-topic-screen-review-parent-container'

  const stageHeading = ownerDocument.createElement('h2')
  stageHeading.className = 'bt-create-import-topic-screen-review-parent-header'
  stageHeading.textContent = PARENT_SCREEN_HEADER_TEXT
  stageContainer.appendChild(stageHeading)

  const topicNameLabelElement = ownerDocument.createElement('p')
  topicNameLabelElement.className = 'bt-create-import-topic-screen-field-label'
  topicNameLabelElement.textContent = TOPIC_NAME_LABEL_TEXT
  stageContainer.appendChild(topicNameLabelElement)

  const topicNameFieldHost = ownerDocument.createElement('div')
  topicNameFieldHost.className = 'bt-create-import-topic-screen-topic-name-field-host'
  stageContainer.appendChild(topicNameFieldHost)
  const topicNameField = renderSecureVisibleTextField(topicNameFieldHost, { placeholder: TOPIC_NAME_LABEL_TEXT })
  // Seed with the current template name by appending each character.
  for (const oneCharacter of currentTemplate.name || '') {
    topicNameField.fieldRegistration.appendCharacter(oneCharacter)
  }

  const durationCheckboxLabel = ownerDocument.createElement('label')
  durationCheckboxLabel.className = 'bt-create-import-topic-screen-duration-checkbox-label'
  const durationCheckboxInput = ownerDocument.createElement('input')
  durationCheckboxInput.type = 'checkbox'
  durationCheckboxInput.className = 'bt-create-import-topic-screen-duration-checkbox'
  durationCheckboxInput.checked = !!currentTemplate.eventWithDuration
  const durationCheckboxText = ownerDocument.createElement('span')
  durationCheckboxText.textContent = ' ' + DURATION_CHECKBOX_LABEL_TEXT
  durationCheckboxLabel.appendChild(durationCheckboxInput)
  durationCheckboxLabel.appendChild(durationCheckboxText)
  stageContainer.appendChild(durationCheckboxLabel)

  const colorButton = ownerDocument.createElement('button')
  colorButton.type = 'button'
  colorButton.className = 'bt-create-import-topic-screen-color-button'
  colorButton.textContent = COLOR_BUTTON_LABEL_TEXT
  const initialColorHex = (currentTemplate.color && currentTemplate.color.hex) || '#9b59b6'
  colorButton.style.backgroundColor = initialColorHex
  colorButton.addEventListener('click', stageEventHandlers.onColorButtonClicked)
  stageContainer.appendChild(colorButton)

  const actionButtonsContainer = ownerDocument.createElement('div')
  actionButtonsContainer.className = 'bt-create-import-topic-screen-action-buttons'
  stageContainer.appendChild(actionButtonsContainer)

  const cancelButton = ownerDocument.createElement('button')
  cancelButton.type = 'button'
  cancelButton.className = 'bt-create-import-topic-screen-review-parent-cancel-button'
  cancelButton.textContent = CANCEL_BUTTON_LABEL_TEXT
  cancelButton.addEventListener('click', stageEventHandlers.onCancelRequested)
  actionButtonsContainer.appendChild(cancelButton)

  const nextButton = ownerDocument.createElement('button')
  nextButton.type = 'button'
  nextButton.className = 'bt-create-import-topic-screen-review-parent-next-button'
  nextButton.textContent = NEXT_BUTTON_LABEL_TEXT
  nextButton.addEventListener('click', function handleNextClick() {
    const editedTopicName = topicNameField.readBufferedContent()
    const editedEventWithDurationFlag = durationCheckboxInput.checked
    stageEventHandlers.onNextRequested({
      editedTopicName,
      editedEventWithDurationFlag
    })
  })
  actionButtonsContainer.appendChild(nextButton)

  return { stageContainer, topicNameField, durationCheckboxInput, colorButton }
}
