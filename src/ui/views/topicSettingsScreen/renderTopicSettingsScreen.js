// The user's topics; tapping one opens it to be changed. Below them, topics that
// only entries still know; tapping one brings it back. Looks like the Remove
// Topics screen and uses its styles.
//
// Signature: renderTopicSettingsScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { userTopics: TrackedPropertyDefinition[],
//                       missingTopics, from listMissingTopics,
//                       restored?: { topicName, sectionHeight, scrollTop }, after one
//                       was brought back: it is marked, and nothing moves up }
//   eventCallbacks:   { onTopicChosen(topicId), onBackRequested(),
//                       onRestoreRequested(topicName, { sectionHeight, scrollTop }) }
// Returns a cleanup function.

import { filterRootTopicsFromUserTopicList } from '../../../topics/filterRootTopicsFromUserTopicList.js'

// Also the name of the menu item.
const SCREEN_HEADER_TEXT = 'Topic settings'
const EMPTY_STATE_MESSAGE_TEXT = 'No topics yet'
const RESTORE_SECTION_LABEL_TEXT = 'Restore missing'
const RESTORE_HINT_TEXT = 'These are in your entries, but no longer in your topics.'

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

  const screenContainer = appendElement(rootElement, 'div', 'bt-remove-topics-screen-container bt-screen-column')
  appendElement(screenContainer, 'h2', 'bt-remove-topics-screen-header', SCREEN_HEADER_TEXT)
  const listElement = appendElement(screenContainer, 'div', 'bt-remove-topics-screen-topic-list bt-scrolling-content')
  const rootTopics = filterRootTopicsFromUserTopicList(applicationState.userTopics)
  if (rootTopics.length === 0) appendElement(listElement, 'p', 'bt-remove-topics-screen-empty-message', EMPTY_STATE_MESSAGE_TEXT)
  const { missingTopics = [], restored } = applicationState
  let restoredTopicButton = null
  for (const { id, name } of rootTopics) {
    const topicButton = appendElement(listElement, 'button', 'bt-create-import-topic-screen-default-template-button', name)
    topicButton.addEventListener('click', () => eventCallbacks.onTopicChosen(id))
    if (restored && restored.topicName === name) {
      topicButton.classList.add('bt-create-import-topic-screen-restored-topic')
      restoredTopicButton = topicButton
    }
  }

  if (missingTopics.length > 0 || restored) {
    const restoreElement = appendElement(listElement, 'section', 'bt-create-import-topic-screen-restore')
    if (restored) restoreElement.style.minHeight = restored.sectionHeight + 'px'
    if (missingTopics.length > 0) {
      appendElement(restoreElement, 'p', 'bt-create-import-topic-screen-summary-section-label', RESTORE_SECTION_LABEL_TEXT)
      appendElement(restoreElement, 'p', 'bt-create-import-topic-screen-restore-hint', RESTORE_HINT_TEXT)
    }
    for (const { topicName, entryCount } of missingTopics) {
      appendElement(restoreElement, 'button', 'bt-create-import-topic-screen-restore-button', '+ ' + topicName + ' · ' + entryCount + (entryCount === 1 ? ' entry' : ' entries'))
        .addEventListener('click', () => eventCallbacks.onRestoreRequested(topicName, {
          sectionHeight: restoreElement.getBoundingClientRect().height, scrollTop: listElement.scrollTop
        }))
    }
  }
  const actionBar = appendElement(screenContainer, 'div', 'bt-remove-topics-screen-action-buttons bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-remove-topics-screen-back-button bt-themed-back-button', 'Back')
    .addEventListener('click', () => eventCallbacks.onBackRequested())

  if (restored) {
    listElement.scrollTop = restored.scrollTop
    // Screen readers say its name.
    restoredTopicButton?.focus({ preventScroll: true })
    if (typeof restoredTopicButton?.scrollIntoView === 'function') restoredTopicButton.scrollIntoView({ block: 'nearest' })
  }

  return function cleanupTopicSettingsScreen() { rootElement.replaceChildren() }
}
