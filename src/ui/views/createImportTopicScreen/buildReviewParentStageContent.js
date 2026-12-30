// Renders the reviewingTopic parent screen: secure name field, "Allow a time
// range" checkbox with the auto-end time, color button (opens picker), Cancel / Next. Mirrors v1.
// explainsTopics: also show how topics work, for people without entries.
// isEditing: for a topic that already exists.
// Every event handler gets what was changed.

import { pickReadableTextColor } from '../../../colors/pickReadableTextColor.js'
import { defaultTopicColor } from '../../../colors/topicColorPalette.js'
import { renderSecureVisibleTextField } from '../../../secureInput/renderSecureVisibleTextField.js'
import { clampAutoEndMinutes } from '../../../topics/clampAutoEndMinutes.js'
import topicTimeRange from '../../../topics/topicTimeRange.json' with { type: 'json' }
import { renderDurationStepper } from '../../widgets/durationStepper/renderDurationStepper.js'

const PARENT_SCREEN_HEADER_TEXT = 'Set Up New Topic'
const EDITING_HEADER_TEXT = 'Edit Topic'
const TOPIC_NAME_LABEL_TEXT = 'Topic Name'
const DURATION_CHECKBOX_LABEL_TEXT = 'Allow a time range'
const DURATION_HINT_TEXT = 'For something that lasts a while, like a migraine. An entry then has a start and an end, and you can fill in the end later.'
const AUTO_END_LABEL_TEXT = 'Ends by itself after'
const AUTO_END_HINT_TEXT = 'If you never fill in the end, the entry ends after this time. You can always set another end.'
const HOW_TOPICS_WORK_TEXTS = [
  'Add TOPICS to create ENTRIES',
  'You can import existing topics or create new',
  'When you import, you can alter any details'
]
const CANCEL_LEADS_HOME_TEXT = 'Press cancel to go to home screen'
const COLOR_BUTTON_LABEL_TEXT = 'Topic Color'
const CANCEL_BUTTON_LABEL_TEXT = 'Cancel'
const NEXT_BUTTON_LABEL_TEXT = 'Next'

export function buildReviewParentStageContent(ownerDocument, currentTemplate, stageEventHandlers, { explainsTopics, cancelLeadsHome, isEditing }) {
  const stageContainer = ownerDocument.createElement('div')
  stageContainer.className = 'bt-create-import-topic-screen-review-parent-container'

  const stageHeading = ownerDocument.createElement('h2')
  stageHeading.className = 'bt-create-import-topic-screen-review-parent-header'
  stageHeading.textContent = isEditing ? EDITING_HEADER_TEXT : PARENT_SCREEN_HEADER_TEXT
  stageContainer.appendChild(stageHeading)

  const topicNameLabelElement = ownerDocument.createElement('p')
  topicNameLabelElement.className = 'bt-create-import-topic-screen-field-label'
  topicNameLabelElement.textContent = TOPIC_NAME_LABEL_TEXT
  stageContainer.appendChild(topicNameLabelElement)

  const topicNameFieldHost = ownerDocument.createElement('div')
  topicNameFieldHost.className = 'bt-create-import-topic-screen-topic-name-field-host'
  stageContainer.appendChild(topicNameFieldHost)
  const topicNameField = renderSecureVisibleTextField(topicNameFieldHost, { placeholder: TOPIC_NAME_LABEL_TEXT, onReturnPressed: () => nextButton.click() })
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

  let autoEndMinutes = clampAutoEndMinutes(currentTemplate.autoEndMinutes)
  const autoEndElement = ownerDocument.createElement('div')
  autoEndElement.className = 'bt-create-import-topic-screen-auto-end'
  stageContainer.appendChild(autoEndElement)
  function showAutoEnd() {
    autoEndElement.replaceChildren()
    autoEndElement.hidden = !durationCheckboxInput.checked
    if (autoEndElement.hidden) return
    const autoEndLabelElement = ownerDocument.createElement('p')
    autoEndLabelElement.className = 'bt-create-import-topic-screen-field-label'
    autoEndLabelElement.textContent = AUTO_END_LABEL_TEXT
    autoEndElement.appendChild(autoEndLabelElement)
    renderDurationStepper(autoEndElement, { ...topicTimeRange.autoEndMinutes, minuteCount: autoEndMinutes }, {
      onMinuteCountChanged(changedMinuteCount) { autoEndMinutes = changedMinuteCount }
    })
    const autoEndHintElement = ownerDocument.createElement('p')
    autoEndHintElement.className = 'bt-create-import-topic-screen-auto-end-hint'
    autoEndHintElement.textContent = AUTO_END_HINT_TEXT
    autoEndElement.appendChild(autoEndHintElement)
  }
  durationCheckboxInput.addEventListener('change', showAutoEnd)
  showAutoEnd()

  const colorButton = ownerDocument.createElement('button')
  colorButton.type = 'button'
  colorButton.className = 'bt-create-import-topic-screen-color-button'
  colorButton.textContent = COLOR_BUTTON_LABEL_TEXT
  const initialColorHex = (currentTemplate.color && currentTemplate.color.hex) || defaultTopicColor.hex
  colorButton.style.backgroundColor = initialColorHex
  colorButton.style.setProperty('--topic-text-color', pickReadableTextColor(initialColorHex))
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
  actionButtonsContainer.className = 'bt-create-import-topic-screen-action-bar bt-fixed-bottom-action-bar bt-create-import-topic-screen-action-buttons'

  const cancelButton = ownerDocument.createElement('button')
  cancelButton.type = 'button'
  cancelButton.className = 'bt-create-import-topic-screen-review-parent-cancel-button'
  cancelButton.textContent = CANCEL_BUTTON_LABEL_TEXT
  cancelButton.addEventListener('click', () => stageEventHandlers.onCancelRequested(readEditedTopic()))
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
      editedEventWithDurationFlag: durationCheckboxInput.checked,
      editedAutoEndMinutes: autoEndMinutes
    }
  }

  return { stageContainer, actionBar: actionButtonsContainer, topicNameField, durationCheckboxInput, colorButton }
}
