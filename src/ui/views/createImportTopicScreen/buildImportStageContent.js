// Renders the waitingForImportFile stage: header + example-template dropdown +
// secure visible-text JSON paste field + "Import Custom Topic" submit + "Back".
// Mirrors v1.

import { renderSecureVisibleTextField } from '../../../secureInput/renderSecureVisibleTextField.js'

const IMPORT_HEADER_TEXT = 'Import Topic Template'
const SUBMIT_IMPORT_BUTTON_LABEL_TEXT = 'Import Custom Topic'
const BACK_BUTTON_LABEL_TEXT = 'Back'
const IMPORT_FIELD_PLACEHOLDER_TEXT = 'Paste your topic JSON here'
const CUSTOM_TOPIC_LABEL_TEXT = 'Custom Topic JSON'
const EXAMPLE_DROPDOWN_LABEL_TEXT = 'Or load an example topic'
const EXAMPLE_DROPDOWN_PLACEHOLDER_TEXT = '-- Choose an example --'

export function buildImportStageContent(ownerDocument, stageEventHandlers, providedAvailableExampleTemplates) {
  const stageContainer = ownerDocument.createElement('div')
  stageContainer.className = 'bt-create-import-topic-screen-import-container'

  const stageHeading = ownerDocument.createElement('h2')
  stageHeading.className = 'bt-create-import-topic-screen-import-header'
  stageHeading.textContent = IMPORT_HEADER_TEXT
  stageContainer.appendChild(stageHeading)

  const availableExampleTemplates = providedAvailableExampleTemplates || []
  if (availableExampleTemplates.length > 0) {
    const exampleDropdownLabelElement = ownerDocument.createElement('p')
    exampleDropdownLabelElement.className = 'bt-create-import-topic-screen-example-template-label'
    exampleDropdownLabelElement.textContent = EXAMPLE_DROPDOWN_LABEL_TEXT
    stageContainer.appendChild(exampleDropdownLabelElement)

    const exampleTemplateDropdown = ownerDocument.createElement('select')
    exampleTemplateDropdown.className = 'bt-create-import-topic-screen-example-template-dropdown'
    const placeholderOption = ownerDocument.createElement('option')
    placeholderOption.value = ''
    placeholderOption.textContent = EXAMPLE_DROPDOWN_PLACEHOLDER_TEXT
    exampleTemplateDropdown.appendChild(placeholderOption)
    for (const oneAvailableExample of availableExampleTemplates) {
      const oneExampleOption = ownerDocument.createElement('option')
      oneExampleOption.value = oneAvailableExample.exampleTopicTemplateName
      oneExampleOption.textContent = oneAvailableExample.exampleTopicTemplateName
      exampleTemplateDropdown.appendChild(oneExampleOption)
    }
    exampleTemplateDropdown.addEventListener('change', function handleExampleDropdownChange() {
      const chosenExampleName = exampleTemplateDropdown.value
      if (!chosenExampleName) return
      const matchingExampleEntry = availableExampleTemplates.find(
        (oneAvailableExample) => oneAvailableExample.exampleTopicTemplateName === chosenExampleName
      )
      if (!matchingExampleEntry) return
      const serializedExampleJsonText = JSON.stringify(matchingExampleEntry.exampleTopicTemplate, null, 2)
      stageEventHandlers.onExampleTemplateSelected(serializedExampleJsonText)
    })
    stageContainer.appendChild(exampleTemplateDropdown)
  }

  const customTopicLabelElement = ownerDocument.createElement('p')
  customTopicLabelElement.className = 'bt-create-import-topic-screen-import-field-label'
  customTopicLabelElement.textContent = CUSTOM_TOPIC_LABEL_TEXT
  stageContainer.appendChild(customTopicLabelElement)

  const importFieldHostElement = ownerDocument.createElement('div')
  importFieldHostElement.className = 'bt-create-import-topic-screen-import-field-host'
  stageContainer.appendChild(importFieldHostElement)
  const importJsonField = renderSecureVisibleTextField(importFieldHostElement, {
    placeholder: IMPORT_FIELD_PLACEHOLDER_TEXT
  })

  const submitImportButton = ownerDocument.createElement('button')
  submitImportButton.type = 'button'
  submitImportButton.className = 'bt-create-import-topic-screen-submit-import-button'
  submitImportButton.textContent = SUBMIT_IMPORT_BUTTON_LABEL_TEXT
  submitImportButton.addEventListener('click', function handleSubmitImportClick() {
    const pastedJsonString = importJsonField.readBufferedContent()
    stageEventHandlers.onSubmitImportRequested(pastedJsonString)
  })
  stageContainer.appendChild(submitImportButton)

  const backButton = ownerDocument.createElement('button')
  backButton.type = 'button'
  backButton.className = 'bt-create-import-topic-screen-import-back-button'
  backButton.textContent = BACK_BUTTON_LABEL_TEXT
  backButton.addEventListener('click', stageEventHandlers.onBackRequested)
  stageContainer.appendChild(backButton)

  return { stageContainer, importJsonField }
}
