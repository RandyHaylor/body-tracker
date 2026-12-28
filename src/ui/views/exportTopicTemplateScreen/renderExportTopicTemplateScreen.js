// Pick a root topic and view its full nested template as pretty-printed JSON
// copyable to the clipboard for sharing/import elsewhere. Mirrors v1:
// migrane-tracker_t_stitch/src/components/ExportTopicTemplate.vue.
//
// Two-level back behavior (v1): if a topic is selected, Back returns to the
// topic list; otherwise Back invokes onCancelled.
//
// Signature: renderExportTopicTemplateScreen(rootElement, applicationState, eventCallbacks)
// applicationState: { userTopics: TrackedPropertyDefinition[] }
// eventCallbacks: { onCopiedToClipboardConfirmed(), onCancelled() }
// Returns a cleanup function.

import { unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate } from '../../../topics/unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate.js'

const SCREEN_HEADER_TEXT = 'Export Topic Template'
const EMPTY_STATE_MESSAGE_TEXT = 'No topics to export'
const BACK_BUTTON_LABEL_TEXT = 'Back'
const COPY_BUTTON_LABEL_TEXT = 'Copy to Clipboard'

function filterRootTopicsFromUserTopics(userTopics) {
  return (userTopics || []).filter((oneTopic) => oneTopic.depth === 0)
}

export function renderExportTopicTemplateScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()

  const userTopicList = (applicationState && applicationState.userTopics) || []
  let currentlySelectedRootTopicId = null

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-export-topic-template-screen-container bt-screen-column'

  const screenHeading = ownerDocument.createElement('h2')
  screenHeading.className = 'bt-export-topic-template-screen-header'
  screenHeading.textContent = SCREEN_HEADER_TEXT
  screenContainer.appendChild(screenHeading)

  const viewBodyContainer = ownerDocument.createElement('div')
  viewBodyContainer.className = 'bt-export-topic-template-screen-body bt-scrolling-content'
  screenContainer.appendChild(viewBodyContainer)

  const actionButtonsContainer = ownerDocument.createElement('div')
  actionButtonsContainer.className = 'bt-export-topic-template-screen-action-buttons bt-fixed-bottom-action-bar'
  screenContainer.appendChild(actionButtonsContainer)

  const backButtonElement = ownerDocument.createElement('button')
  backButtonElement.type = 'button'
  backButtonElement.className = 'bt-export-topic-template-screen-back-button bt-themed-back-button'
  backButtonElement.textContent = BACK_BUTTON_LABEL_TEXT
  const handleBackButtonClick = function handleBackButtonClick() {
    if (currentlySelectedRootTopicId !== null) {
      currentlySelectedRootTopicId = null
      rebuildBodyContents()
    } else if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') {
      eventCallbacks.onCancelled()
    }
  }
  backButtonElement.addEventListener('click', handleBackButtonClick)
  actionButtonsContainer.appendChild(backButtonElement)

  function rebuildBodyContents() {
    viewBodyContainer.replaceChildren()
    if (currentlySelectedRootTopicId === null) {
      buildTopicListView()
    } else {
      buildJsonOutputView()
    }
  }

  function buildTopicListView() {
    const rootTopicList = filterRootTopicsFromUserTopics(userTopicList)
    if (rootTopicList.length === 0) {
      const emptyStateMessageElement = ownerDocument.createElement('p')
      emptyStateMessageElement.className = 'bt-export-topic-template-screen-empty-message'
      emptyStateMessageElement.textContent = EMPTY_STATE_MESSAGE_TEXT
      viewBodyContainer.appendChild(emptyStateMessageElement)
      return
    }
    for (const oneRootTopic of rootTopicList) {
      const topicButtonElement = ownerDocument.createElement('button')
      topicButtonElement.type = 'button'
      topicButtonElement.className = 'bt-export-topic-template-screen-topic-button'
      topicButtonElement.setAttribute('data-testid', 'bt-export-topic-template-screen-topic-' + oneRootTopic.id)
      topicButtonElement.textContent = oneRootTopic.name
      topicButtonElement.addEventListener('click', function handleTopicSelect() {
        currentlySelectedRootTopicId = oneRootTopic.id
        rebuildBodyContents()
      })
      viewBodyContainer.appendChild(topicButtonElement)
    }
  }

  function buildJsonOutputView() {
    const nestedTemplate = unflattenTrackedPropertyDefinitionListIntoNestedTopicTemplate(
      currentlySelectedRootTopicId,
      userTopicList
    )
    const exportedJsonString = JSON.stringify(nestedTemplate, null, 2)

    const jsonOutputElement = ownerDocument.createElement('pre')
    jsonOutputElement.className = 'bt-export-topic-template-screen-json-output'
    jsonOutputElement.setAttribute('data-testid', 'bt-export-topic-template-screen-json-output')
    jsonOutputElement.textContent = exportedJsonString
    viewBodyContainer.appendChild(jsonOutputElement)

    const copyButtonElement = ownerDocument.createElement('button')
    copyButtonElement.type = 'button'
    copyButtonElement.className = 'bt-export-topic-template-screen-copy-button'
    copyButtonElement.textContent = COPY_BUTTON_LABEL_TEXT
    copyButtonElement.addEventListener('click', async function handleCopyButtonClick() {
      const clipboardObject = (globalThis.navigator && globalThis.navigator.clipboard) || null
      if (clipboardObject && typeof clipboardObject.writeText === 'function') {
        await clipboardObject.writeText(exportedJsonString)
      }
      if (eventCallbacks && typeof eventCallbacks.onCopiedToClipboardConfirmed === 'function') {
        eventCallbacks.onCopiedToClipboardConfirmed()
      }
    })
    viewBodyContainer.appendChild(copyButtonElement)
  }

  rebuildBodyContents()
  rootElement.appendChild(screenContainer)

  return function cleanupExportTopicTemplateScreen() {
    backButtonElement.removeEventListener('click', handleBackButtonClick)
    rootElement.replaceChildren()
  }
}
