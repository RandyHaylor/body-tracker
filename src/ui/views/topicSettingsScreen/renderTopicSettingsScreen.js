// The user's topics; tapping one opens it to be changed. Looks like the Remove
// Topics screen and uses its styles.
//
// Signature: renderTopicSettingsScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { userTopics: TrackedPropertyDefinition[] }
//   eventCallbacks:   { onTopicChosen(topicId), onBackRequested() }
// Returns a cleanup function.

import { filterRootTopicsFromUserTopicList } from '../../../topics/filterRootTopicsFromUserTopicList.js'

// Also the name of the menu item.
const SCREEN_HEADER_TEXT = 'Topic settings'
const EMPTY_STATE_MESSAGE_TEXT = 'No topics yet'

export function renderTopicSettingsScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  rootElement.replaceChildren()

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const screenContainer = appendElement(rootElement, 'div', 'bt-remove-topics-screen-container')
  appendElement(screenContainer, 'h2', 'bt-remove-topics-screen-header', SCREEN_HEADER_TEXT)
  const listElement = appendElement(screenContainer, 'div', 'bt-remove-topics-screen-topic-list')
  const rootTopics = filterRootTopicsFromUserTopicList(applicationState.userTopics)
  if (rootTopics.length === 0) appendElement(listElement, 'p', 'bt-remove-topics-screen-empty-message', EMPTY_STATE_MESSAGE_TEXT)
  for (const { id, name } of rootTopics) {
    appendElement(listElement, 'button', 'bt-create-import-topic-screen-default-template-button', name)
      .addEventListener('click', () => eventCallbacks.onTopicChosen(id))
  }
  const actionBar = appendElement(screenContainer, 'div', 'bt-remove-topics-screen-action-buttons bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-remove-topics-screen-back-button bt-themed-back-button', 'Back')
    .addEventListener('click', () => eventCallbacks.onBackRequested())

  return function cleanupTopicSettingsScreen() { rootElement.replaceChildren() }
}
