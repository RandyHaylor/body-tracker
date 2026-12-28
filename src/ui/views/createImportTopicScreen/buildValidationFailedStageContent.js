// Renders the validationFailed stage: list of error strings + "Cancel" / "Try
// Again" buttons. Mirrors v1.

const VALIDATION_FAILED_HEADER_TEXT = 'Validation Failed'
const CANCEL_BUTTON_LABEL_TEXT = 'Cancel'
const TRY_AGAIN_BUTTON_LABEL_TEXT = 'Try Again'

export function buildValidationFailedStageContent(ownerDocument, validationErrorList, stageEventHandlers) {
  const stageContainer = ownerDocument.createElement('div')
  stageContainer.className = 'bt-create-import-topic-screen-validation-failed-container'

  const stageHeading = ownerDocument.createElement('h2')
  stageHeading.className = 'bt-create-import-topic-screen-validation-failed-header'
  stageHeading.textContent = VALIDATION_FAILED_HEADER_TEXT
  stageContainer.appendChild(stageHeading)

  const errorListContainer = ownerDocument.createElement('ul')
  errorListContainer.className = 'bt-create-import-topic-screen-validation-error-list'
  for (const oneErrorString of validationErrorList) {
    const errorListItem = ownerDocument.createElement('li')
    errorListItem.textContent = oneErrorString
    errorListContainer.appendChild(errorListItem)
  }
  stageContainer.appendChild(errorListContainer)

  const actionBar = ownerDocument.createElement('div')
  actionBar.className = 'bt-create-import-topic-screen-action-bar bt-fixed-bottom-action-bar bt-create-import-topic-screen-action-bar--stacked'

  const cancelButton = ownerDocument.createElement('button')
  cancelButton.type = 'button'
  cancelButton.className = 'bt-create-import-topic-screen-validation-cancel-button'
  cancelButton.textContent = CANCEL_BUTTON_LABEL_TEXT
  cancelButton.addEventListener('click', stageEventHandlers.onCancelRequested)
  actionBar.appendChild(cancelButton)

  const tryAgainButton = ownerDocument.createElement('button')
  tryAgainButton.type = 'button'
  tryAgainButton.className = 'bt-create-import-topic-screen-validation-try-again-button'
  tryAgainButton.textContent = TRY_AGAIN_BUTTON_LABEL_TEXT
  tryAgainButton.addEventListener('click', stageEventHandlers.onTryAgainRequested)
  actionBar.appendChild(tryAgainButton)

  return { stageContainer, actionBar }
}
