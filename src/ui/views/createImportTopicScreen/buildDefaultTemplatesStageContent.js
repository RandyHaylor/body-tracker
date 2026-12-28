// The window with the default templates: a button for each, then Back.
//
// Signature: buildDefaultTemplatesStageContent(ownerDocument, defaultTemplates, stageEventHandlers)
//   defaultTemplates:   { templateName, template }[]
//   stageEventHandlers: { onTemplateChosen(template), onBackRequested() }

const HEADER_TEXT = 'Default Templates'
const HELP_TEXT = 'Pick one to start with. You can change everything before you save it.'
const BACK_BUTTON_LABEL_TEXT = 'Back'

export function buildDefaultTemplatesStageContent(ownerDocument, defaultTemplates, stageEventHandlers) {
  const stageContainer = ownerDocument.createElement('div')
  stageContainer.className = 'bt-create-import-topic-screen-default-templates-container'

  function appendElement(tagName, className, textContent, parentElement = stageContainer) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  appendElement('h2', 'bt-create-import-topic-screen-import-header', HEADER_TEXT)
  appendElement('p', 'bt-create-import-topic-screen-default-templates-help', HELP_TEXT)
  for (const { templateName, template } of defaultTemplates) {
    appendElement('button', 'bt-create-import-topic-screen-default-template-button', templateName)
      .addEventListener('click', () => stageEventHandlers.onTemplateChosen(template))
  }
  const actionBar = ownerDocument.createElement('div')
  actionBar.className = 'bt-create-import-topic-screen-action-bar bt-fixed-bottom-action-bar'
  appendElement('button', 'bt-themed-back-button', BACK_BUTTON_LABEL_TEXT, actionBar)
    .addEventListener('click', () => stageEventHandlers.onBackRequested())
  return { stageContainer, actionBar }
}
