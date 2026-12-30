// Renders the per-detail review sub-stage. For each non-root detail (depth >= 1)
// the user reviews / edits the detail's name, numeric/text enable toggles, and
// numeric default value. Mirrors v1 CreateImportTopic.vue's "reviewing-detail"
// screen.
//
// Signature: buildReviewDetailStageContent(ownerDocument, stageData, stageEventHandlers)
//   stageData: { parentTopicName, currentDetail, isOnlyDetail, detailDisplayIndex, totalDetailCount,
//                isEditing: the topic already exists }
//   stageEventHandlers: { onBackRequested(payload), onNextRequested(payload), onRemoveDetailRequested }

import { renderSecureVisibleTextField } from '../../../secureInput/renderSecureVisibleTextField.js'
import { renderNumericDial } from '../../widgets/numericDial/renderNumericDial.js'

const DETAIL_NAME_LABEL_TEXT = 'Detail Name'
const NUMERIC_ENABLED_LABEL_TEXT = 'Enable numeric value'
const TEXT_ENABLED_LABEL_TEXT = 'Enable text value'
const NUMERIC_HINT_TEXT = 'Enabling numeric values for this detail unlocks the built-in graph view.'
const NUMERIC_DEFAULT_LABEL_TEXT = 'Numeric default value'
const TEXT_DEFAULT_LABEL_TEXT = 'Default text (optional)'
const BACK_BUTTON_LABEL_TEXT = 'Back'
const NEXT_BUTTON_LABEL_TEXT = 'Next'
const REMOVE_DETAIL_BUTTON_LABEL_TEXT = 'Remove this detail'

export function buildReviewDetailStageContent(ownerDocument, stageData, stageEventHandlers) {
  const stageContainer = ownerDocument.createElement('div')
  stageContainer.className = 'bt-create-import-topic-screen-review-detail-container'

  const parentTopicCaption = ownerDocument.createElement('p')
  parentTopicCaption.className = 'bt-create-import-topic-screen-review-detail-parent-caption'
  const topicNameText = (stageData.parentTopicName || '').toUpperCase()
  const positionText = stageData.detailDisplayIndex + ' of ' + stageData.totalDetailCount
  parentTopicCaption.textContent = stageData.isEditing
    ? 'Detail ' + positionText + ' of ' + topicNameText
    : 'Adding detail ' + positionText + ' for new ' + topicNameText + ' topic'
  stageContainer.appendChild(parentTopicCaption)

  const detailNameLabel = ownerDocument.createElement('p')
  detailNameLabel.className = 'bt-create-import-topic-screen-review-detail-field-label'
  detailNameLabel.textContent = DETAIL_NAME_LABEL_TEXT
  stageContainer.appendChild(detailNameLabel)

  const detailNameFieldHost = ownerDocument.createElement('div')
  detailNameFieldHost.className = 'bt-create-import-topic-screen-review-detail-name-field-host'
  stageContainer.appendChild(detailNameFieldHost)
  const detailNameField = renderSecureVisibleTextField(detailNameFieldHost, { placeholder: DETAIL_NAME_LABEL_TEXT, onReturnPressed: () => nextButton.click() })
  for (const oneCharacter of stageData.currentDetail.name || '') {
    detailNameField.fieldRegistration.appendCharacter(oneCharacter)
  }

  const numericEnabledLabel = ownerDocument.createElement('label')
  numericEnabledLabel.className = 'bt-create-import-topic-screen-review-detail-numeric-checkbox-label'
  const detailNumericEnabledCheckbox = ownerDocument.createElement('input')
  detailNumericEnabledCheckbox.type = 'checkbox'
  detailNumericEnabledCheckbox.className = 'bt-create-import-topic-screen-review-detail-numeric-checkbox'
  detailNumericEnabledCheckbox.checked = !!stageData.currentDetail.enabledFields.numeric.enabled
  const numericEnabledText = ownerDocument.createElement('span')
  numericEnabledText.textContent = ' ' + NUMERIC_ENABLED_LABEL_TEXT
  numericEnabledLabel.appendChild(detailNumericEnabledCheckbox)
  numericEnabledLabel.appendChild(numericEnabledText)
  stageContainer.appendChild(numericEnabledLabel)

  const numericHintElement = ownerDocument.createElement('p')
  numericHintElement.className = 'bt-create-import-topic-screen-field-hint'
  numericHintElement.textContent = NUMERIC_HINT_TEXT
  stageContainer.appendChild(numericHintElement)

  const numericDefaultLabel = ownerDocument.createElement('p')
  numericDefaultLabel.className = 'bt-create-import-topic-screen-review-detail-numeric-default-label'
  numericDefaultLabel.textContent = NUMERIC_DEFAULT_LABEL_TEXT
  stageContainer.appendChild(numericDefaultLabel)

  const numericDialHostElement = ownerDocument.createElement('div')
  numericDialHostElement.className = 'bt-create-import-topic-screen-review-detail-numeric-dial-host'
  stageContainer.appendChild(numericDialHostElement)
  let currentNumericDefaultValue = stageData.currentDetail.enabledFields.numeric.defaultValue
  // An imported temperature detail is typed on every entry: no default to pick.
  if (stageData.currentDetail.enabledFields.numeric.isTemperature) {
    for (const oneElement of [numericEnabledLabel, numericHintElement, numericDefaultLabel, numericDialHostElement]) oneElement.hidden = true
  }
  renderNumericDial(numericDialHostElement, {
    selectedNumericValue: currentNumericDefaultValue,
    isDisabled: !detailNumericEnabledCheckbox.checked
  }, {
    onValueSelected(selectedNumericValue) {
      currentNumericDefaultValue = selectedNumericValue
    }
  })

  const textEnabledLabel = ownerDocument.createElement('label')
  textEnabledLabel.className = 'bt-create-import-topic-screen-review-detail-text-checkbox-label'
  const detailTextEnabledCheckbox = ownerDocument.createElement('input')
  detailTextEnabledCheckbox.type = 'checkbox'
  detailTextEnabledCheckbox.className = 'bt-create-import-topic-screen-review-detail-text-checkbox'
  detailTextEnabledCheckbox.checked = !!stageData.currentDetail.enabledFields.text.enabled
  const textEnabledTextSpan = ownerDocument.createElement('span')
  textEnabledTextSpan.textContent = ' ' + TEXT_ENABLED_LABEL_TEXT
  textEnabledLabel.appendChild(detailTextEnabledCheckbox)
  textEnabledLabel.appendChild(textEnabledTextSpan)
  stageContainer.appendChild(textEnabledLabel)

  const textDefaultLabel = ownerDocument.createElement('p')
  textDefaultLabel.className = 'bt-create-import-topic-screen-review-detail-text-default-label'
  textDefaultLabel.textContent = TEXT_DEFAULT_LABEL_TEXT
  stageContainer.appendChild(textDefaultLabel)

  const textDefaultFieldHost = ownerDocument.createElement('div')
  textDefaultFieldHost.className = 'bt-create-import-topic-screen-review-detail-text-default-field-host'
  stageContainer.appendChild(textDefaultFieldHost)
  const textDefaultField = renderSecureVisibleTextField(textDefaultFieldHost, { placeholder: TEXT_DEFAULT_LABEL_TEXT, allowsLineBreaks: true })
  for (const oneCharacter of stageData.currentDetail.enabledFields.text.defaultValue || '') {
    textDefaultField.fieldRegistration.appendCharacter(oneCharacter)
  }

  const removeDetailButton = ownerDocument.createElement('button')
  removeDetailButton.type = 'button'
  removeDetailButton.className = 'bt-create-import-topic-screen-review-detail-remove-button'
  removeDetailButton.textContent = REMOVE_DETAIL_BUTTON_LABEL_TEXT
  removeDetailButton.disabled = !!stageData.isOnlyDetail
  removeDetailButton.addEventListener('click', stageEventHandlers.onRemoveDetailRequested)
  stageContainer.appendChild(removeDetailButton)

  const actionButtonsContainer = ownerDocument.createElement('div')
  actionButtonsContainer.className = 'bt-create-import-topic-screen-action-bar bt-fixed-bottom-action-bar bt-create-import-topic-screen-action-buttons'

  const backButton = ownerDocument.createElement('button')
  backButton.type = 'button'
  backButton.className = 'bt-create-import-topic-screen-review-detail-back-button'
  backButton.textContent = BACK_BUTTON_LABEL_TEXT
  backButton.addEventListener('click', () => stageEventHandlers.onBackRequested(readEditedDetail()))
  actionButtonsContainer.appendChild(backButton)

  const nextButton = ownerDocument.createElement('button')
  nextButton.type = 'button'
  nextButton.className = 'bt-create-import-topic-screen-review-detail-next-button'
  nextButton.textContent = NEXT_BUTTON_LABEL_TEXT
  nextButton.addEventListener('click', () => stageEventHandlers.onNextRequested(readEditedDetail()))
  actionButtonsContainer.appendChild(nextButton)

  function readEditedDetail() {
    return {
      editedDetailName: detailNameField.readBufferedContent(),
      editedNumericEnabled: detailNumericEnabledCheckbox.checked,
      editedTextEnabled: detailTextEnabledCheckbox.checked,
      editedNumericDefaultValue: currentNumericDefaultValue,
      editedTextDefaultValue: textDefaultField.readBufferedContent()
    }
  }

  return {
    stageContainer,
    actionBar: actionButtonsContainer,
    detailNameField,
    detailNumericEnabledCheckbox,
    detailTextEnabledCheckbox,
    textDefaultField
  }
}
