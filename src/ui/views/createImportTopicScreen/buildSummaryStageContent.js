// Renders the final-review summary sub-stage that the user sees just before
// committing. Lists the assembled topic name plus each child detail by name.
// Mirrors v1 CreateImportTopic.vue's "topic-summary" screen.
//
// Signature: buildSummaryStageContent(ownerDocument, assembledTopicTemplate, stageEventHandlers, editingOptions)
//   stageEventHandlers: { onBackRequested, onSaveRequested, onCancelRequested, onAddDetailRequested,
//                         onDetailRequested(detailIndex), onRestoreRequested(detail) }
//   editingOptions: only for a topic that already exists. Its details can then be
//                   tapped. { missingDetails, from listMissingTopicDetails,
//                   restoreSectionHeight: at least so many pixels, 0 for none }

const NEW_TOPIC_HEADER_TEXT = 'NEW TOPIC'
const EDIT_TOPIC_HEADER_TEXT = 'EDIT TOPIC'
const DETAILS_SECTION_LABEL_TEXT = 'DETAILS'
const BACK_BUTTON_LABEL_TEXT = 'Back'
const SAVE_BUTTON_LABEL_TEXT = 'Finish'
const ADD_DETAIL_BUTTON_LABEL_TEXT = 'Add Another Detail'
const CANCEL_BUTTON_LABEL_TEXT = 'Cancel Adding Topic'
const CANCEL_CHANGES_BUTTON_LABEL_TEXT = 'Cancel Changes'
const RESTORE_SECTION_LABEL_TEXT = 'Restore missing'
const RESTORE_HINT_TEXT = 'These are in your entries, but no longer in this topic.'

export function buildSummaryStageContent(ownerDocument, assembledTopicTemplate, stageEventHandlers, editingOptions) {
  const stageContainer = ownerDocument.createElement('div')
  stageContainer.className = 'bt-create-import-topic-screen-summary-container'

  const newTopicSectionLabel = ownerDocument.createElement('p')
  newTopicSectionLabel.className = 'bt-create-import-topic-screen-summary-section-label'
  newTopicSectionLabel.textContent = editingOptions ? EDIT_TOPIC_HEADER_TEXT : NEW_TOPIC_HEADER_TEXT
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
  for (const [detailIndex, oneChildDetail] of (assembledTopicTemplate.children || []).entries()) {
    const oneDetailListItem = ownerDocument.createElement('li')
    const detailNameElement = editingOptions ? ownerDocument.createElement('button') : oneDetailListItem
    detailNameElement.className = 'bt-create-import-topic-screen-summary-detail-item'
    detailNameElement.textContent = oneChildDetail.name
    if (editingOptions) {
      detailNameElement.type = 'button'
      detailNameElement.addEventListener('click', () => stageEventHandlers.onDetailRequested(detailIndex))
      oneDetailListItem.className = 'bt-create-import-topic-screen-summary-detail-row'
      oneDetailListItem.appendChild(detailNameElement)
    }
    detailNameListElement.appendChild(oneDetailListItem)
  }
  stageContainer.appendChild(detailNameListElement)

  if (editingOptions && (editingOptions.missingDetails.length > 0 || editingOptions.restoreSectionHeight > 0)) {
    const restoreElement = ownerDocument.createElement('section')
    restoreElement.className = 'bt-create-import-topic-screen-restore'
    if (editingOptions.restoreSectionHeight > 0) restoreElement.style.minHeight = editingOptions.restoreSectionHeight + 'px'
    const restoreLabel = ownerDocument.createElement('p')
    restoreLabel.className = 'bt-create-import-topic-screen-summary-section-label'
    restoreLabel.textContent = RESTORE_SECTION_LABEL_TEXT
    const restoreHint = ownerDocument.createElement('p')
    restoreHint.className = 'bt-create-import-topic-screen-restore-hint'
    restoreHint.textContent = RESTORE_HINT_TEXT
    if (editingOptions.missingDetails.length > 0) restoreElement.append(restoreLabel, restoreHint)
    for (const { detail, entryCount } of editingOptions.missingDetails) {
      const restoreButton = ownerDocument.createElement('button')
      restoreButton.type = 'button'
      restoreButton.className = 'bt-create-import-topic-screen-restore-button'
      restoreButton.textContent = '+ ' + detail.name + ' · ' + entryCount + (entryCount === 1 ? ' entry' : ' entries')
      restoreButton.addEventListener('click', () => stageEventHandlers.onRestoreRequested(detail))
      restoreElement.appendChild(restoreButton)
    }
    stageContainer.appendChild(restoreElement)
  }

  // The cancel button above Back and Finish: all three always visible (user, 2026-12-27).
  const actionBar = ownerDocument.createElement('div')
  actionBar.className = 'bt-create-import-topic-screen-action-bar bt-fixed-bottom-action-bar bt-create-import-topic-screen-action-bar--stacked'

  const cancelAddingButton = ownerDocument.createElement('button')
  cancelAddingButton.type = 'button'
  cancelAddingButton.className = 'bt-create-import-topic-screen-summary-cancel-button'
  cancelAddingButton.textContent = editingOptions ? CANCEL_CHANGES_BUTTON_LABEL_TEXT : CANCEL_BUTTON_LABEL_TEXT
  cancelAddingButton.addEventListener('click', stageEventHandlers.onCancelRequested)
  actionBar.appendChild(cancelAddingButton)

  const addDetailButton = ownerDocument.createElement('button')
  addDetailButton.type = 'button'
  addDetailButton.className = 'bt-create-import-topic-screen-summary-add-detail-button bt-themed-back-button'
  addDetailButton.textContent = ADD_DETAIL_BUTTON_LABEL_TEXT
  addDetailButton.addEventListener('click', stageEventHandlers.onAddDetailRequested)
  stageContainer.appendChild(addDetailButton)

  const actionButtonsContainer = ownerDocument.createElement('div')
  actionButtonsContainer.className = 'bt-create-import-topic-screen-action-buttons'
  actionBar.appendChild(actionButtonsContainer)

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

  return { stageContainer, actionBar, saveButton, backButton, cancelAddingButton }
}
