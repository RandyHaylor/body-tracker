// Renders the final-review summary sub-stage that the user sees just before
// committing. Lists the assembled topic name plus each child detail by name.
// Mirrors v1 CreateImportTopic.vue's "topic-summary" screen.
//
// Signature: buildSummaryStageContent(ownerDocument, assembledTopicTemplate, stageEventHandlers)
//   stageEventHandlers: { onBackRequested, onSaveRequested, onCancelRequested, onAddDetailRequested }

const NEW_TOPIC_HEADER_TEXT = 'NEW TOPIC'
const DETAILS_SECTION_LABEL_TEXT = 'DETAILS'
const BACK_BUTTON_LABEL_TEXT = 'Back'
const SAVE_BUTTON_LABEL_TEXT = 'Finish'
const ADD_DETAIL_BUTTON_LABEL_TEXT = 'Add Another Detail'
const CANCEL_BUTTON_LABEL_TEXT = 'Cancel Adding Topic'

export function buildSummaryStageContent(ownerDocument, assembledTopicTemplate, stageEventHandlers) {
  const stageContainer = ownerDocument.createElement('div')
  stageContainer.className = 'bt-create-import-topic-screen-summary-container'

  const newTopicSectionLabel = ownerDocument.createElement('p')
  newTopicSectionLabel.className = 'bt-create-import-topic-screen-summary-section-label'
  newTopicSectionLabel.textContent = NEW_TOPIC_HEADER_TEXT
  stageContainer.appendChild(newTopicSectionLabel)

  const summaryTopicNameHeading = ownerDocument.createElement('h2')
  summaryTopicNameHeading.className = 'bt-create-import-topic-screen-summary-topic-name'
  summaryTopicNameHeading.textContent = (assembledTopicTemplate.name || '').toUpperCase()
  stageContainer.appendChild(summaryTopicNameHeading)

  const detailsSectionLabel = ownerDocument.createElement('p')
  detailsSectionLabel.className = 'bt-create-import-topic-screen-summary-section-label'
  detailsSectionLabel.textContent = DETAILS_SECTION_LABEL_TEXT
  stageContainer.appendChild(detailsSectionLabel)

  const detailNameListElement = ownerDocument.createElement('ul')
  detailNameListElement.className = 'bt-create-import-topic-screen-summary-detail-list'
  for (const oneChildDetail of assembledTopicTemplate.children || []) {
    const oneDetailListItem = ownerDocument.createElement('li')
    oneDetailListItem.className = 'bt-create-import-topic-screen-summary-detail-item'
    oneDetailListItem.textContent = oneChildDetail.name
    detailNameListElement.appendChild(oneDetailListItem)
  }
  stageContainer.appendChild(detailNameListElement)

  const cancelAddingButton = ownerDocument.createElement('button')
  cancelAddingButton.type = 'button'
  cancelAddingButton.className = 'bt-create-import-topic-screen-summary-cancel-button'
  cancelAddingButton.textContent = CANCEL_BUTTON_LABEL_TEXT
  cancelAddingButton.addEventListener('click', stageEventHandlers.onCancelRequested)
  stageContainer.appendChild(cancelAddingButton)

  const addDetailButton = ownerDocument.createElement('button')
  addDetailButton.type = 'button'
  addDetailButton.className = 'bt-create-import-topic-screen-summary-add-detail-button bt-themed-back-button'
  addDetailButton.textContent = ADD_DETAIL_BUTTON_LABEL_TEXT
  addDetailButton.addEventListener('click', stageEventHandlers.onAddDetailRequested)
  stageContainer.appendChild(addDetailButton)

  const actionButtonsContainer = ownerDocument.createElement('div')
  actionButtonsContainer.className = 'bt-create-import-topic-screen-summary-action-buttons'
  stageContainer.appendChild(actionButtonsContainer)

  const backButton = ownerDocument.createElement('button')
  backButton.type = 'button'
  backButton.className = 'bt-create-import-topic-screen-summary-back-button'
  backButton.textContent = BACK_BUTTON_LABEL_TEXT
  backButton.addEventListener('click', stageEventHandlers.onBackRequested)
  actionButtonsContainer.appendChild(backButton)

  const saveButton = ownerDocument.createElement('button')
  saveButton.type = 'button'
  saveButton.className = 'bt-create-import-topic-screen-summary-save-button'
  saveButton.textContent = SAVE_BUTTON_LABEL_TEXT
  saveButton.addEventListener('click', stageEventHandlers.onSaveRequested)
  actionButtonsContainer.appendChild(saveButton)

  return { stageContainer, saveButton, backButton, cancelAddingButton }
}
