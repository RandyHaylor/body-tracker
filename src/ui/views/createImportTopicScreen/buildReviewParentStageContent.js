// Renders the reviewingTopic parent screen: secure name field, "Event has
// duration" checkbox, color button (opens picker), Cancel / Next. Mirrors v1.
// explainsTopics: also show how topics work, for people without entries.
// onColorButtonClicked and onNextRequested get what was changed.

import { renderSecureVisibleTextField } from '../../../secureInput/renderSecureVisibleTextField.js'

const PARENT_SCREEN_HEADER_TEXT = 'Set Up New Topic'
const TOPIC_NAME_LABEL_TEXT = 'Topic Name'
const DURATION_CHECKBOX_LABEL_TEXT = 'Event has duration'
const DURATION_HINT_TEXT = "Entries for this topic can be designated as Start, Update, or End of the described situation's time span."
const HOW_TOPICS_WORK_TEXTS = [
  'Add TOPICS to create ENTRIES',
  'You can import existing topics or create new',
  'When you import, you can alter any details'
]
const CANCEL_LEADS_HOME_TEXT = 'Press cancel to go to home screen'
const COLOR_BUTTON_LABEL_TEXT = 'Topic Color'
const CANCEL_BUTTON_LABEL_TEXT = 'Cancel'
const NEXT_BUTTON_LABEL_TEXT = 'Next'

export function buildReviewParentStageContent(ownerDocument, currentTemplate, stageEventHandlers, { explainsTopics, cancelLeadsHome }) {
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

  const durationHintElement = ownerDocument.createElement('p')
  durationHintElement.className = 'bt-create-import-topic-screen-field-hint'
  durationHintElement.textContent = DURATION_HINT_TEXT
  stageContainer.appendChild(durationHintElement)

  const colorButton = ownerDocument.createElement('button')
  colorButton.type = 'button'
  colorButton.className = 'bt-create-import-topic-screen-color-button'
  colorButton.textContent = COLOR_BUTTON_LABEL_TEXT
  const initialColorHex = (currentTemplate.color && currentTemplate.color.hex) || '#9b59b6'
  colorButton.style.backgroundColor = initialColorHex
  colorButton.addEventListener('click', () => stageEventHandlers.onColorButtonClicked(readEditedTopic()))
  stageContainer.appendChild(colorButton)

  if (explainsTopics) {
    const explanationList = ownerDocument.createElement('ul')
    explanationList.className = 'bt-create-import-topic-screen-how-topics-work'
    for (const oneText of HOW_TOPICS_WORK_TEXTS.concat(cancelLeadsHome ? [CANCEL_LEADS_HOME_TEXT] : [])) {
      const explanationItem = ownerDocument.createElement('li')
      explanationItem.textContent = oneText
      explanationList.appendChild(explanationItem)
    }
    stageContainer.appendChild(explanationList)
  }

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
  nextButton.addEventListener('click', () => stageEventHandlers.onNextRequested(readEditedTopic()))
  actionButtonsContainer.appendChild(nextButton)

  function readEditedTopic() {
    return {
      editedTopicName: topicNameField.readBufferedContent(),
      editedEventWithDurationFlag: durationCheckboxInput.checked
    }
  }

  return { stageContainer, topicNameField, durationCheckboxInput, colorButton }
}
