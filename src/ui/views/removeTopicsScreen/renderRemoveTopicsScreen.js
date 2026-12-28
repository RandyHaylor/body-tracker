// Lists root topics; tapping one opens a confirmation above Back that, on
// confirm, fires onTopicRemovalRequested(topicId). Mirrors v1:
// migrane-tracker_t_stitch/src/components/RemoveTopicsScreen.vue.
//
// Signature: renderRemoveTopicsScreen(rootElement, applicationState, eventCallbacks)
// applicationState: { userTopics: TrackedPropertyDefinition[], userEntries: UserEntry[] }
// eventCallbacks: { onTopicRemovalRequested(topicId), onAllRemovalsCompleted() }
// Returns a cleanup function.

const SCREEN_HEADER_TEXT = 'Remove Topics'
const EMPTY_STATE_MESSAGE_TEXT = 'No topics to remove'
const BACK_BUTTON_LABEL_TEXT = 'Back'
const CONFIRM_YES_BUTTON_LABEL_TEXT = 'Yes, Remove'
const CONFIRM_NO_BUTTON_LABEL_TEXT = 'Cancel'

function buildConfirmationMessageForTopicName(topicName, entryCount) {
  if (entryCount > 0) {
    return `${topicName} has ${entryCount === 1 ? '1 entry' : entryCount + ' entries'}. If you remove the topic, ${entryCount === 1 ? 'it stays' : 'they stay'} in My Entries, graphs and reports, but you can't add new ones. You can bring it back in Topic settings. Remove it?`
  }
  return `Are you sure you want to permanently remove the topic '${topicName}'? This action cannot be undone.`
}

function filterRootTopicsFromUserTopics(userTopics) {
  return (userTopics || []).filter((oneTopic) => oneTopic.depth === 0)
}

export function renderRemoveTopicsScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-remove-topics-screen-container bt-screen-column'

  const screenHeading = ownerDocument.createElement('h2')
  screenHeading.className = 'bt-remove-topics-screen-header'
  screenHeading.textContent = SCREEN_HEADER_TEXT
  screenContainer.appendChild(screenHeading)

  const topicListContainer = ownerDocument.createElement('div')
  topicListContainer.className = 'bt-remove-topics-screen-topic-list bt-scrolling-content'
  screenContainer.appendChild(topicListContainer)

  const rootTopicList = filterRootTopicsFromUserTopics(applicationState && applicationState.userTopics)

  if (rootTopicList.length === 0) {
    const emptyStateMessageElement = ownerDocument.createElement('p')
    emptyStateMessageElement.className = 'bt-remove-topics-screen-empty-message'
    emptyStateMessageElement.textContent = EMPTY_STATE_MESSAGE_TEXT
    topicListContainer.appendChild(emptyStateMessageElement)
  }

  const registeredButtonHandlers = []

  function buildAndAppendTopicButton(oneRootTopic) {
    const topicButtonElement = ownerDocument.createElement('button')
    topicButtonElement.type = 'button'
    topicButtonElement.className = 'bt-remove-topics-screen-topic-button'
    topicButtonElement.setAttribute('data-testid', 'bt-remove-topics-screen-topic-' + oneRootTopic.id)
    topicButtonElement.textContent = oneRootTopic.name
    const handleTopicButtonClick = function handleTopicButtonClick() {
      openConfirmationForTopic(oneRootTopic)
    }
    topicButtonElement.addEventListener('click', handleTopicButtonClick)
    registeredButtonHandlers.push({ element: topicButtonElement, handler: handleTopicButtonClick })
    topicListContainer.appendChild(topicButtonElement)
  }

  for (const oneRootTopic of rootTopicList) buildAndAppendTopicButton(oneRootTopic)

  const actionButtonsContainer = ownerDocument.createElement('div')
  actionButtonsContainer.className = 'bt-remove-topics-screen-action-buttons bt-fixed-bottom-action-bar'
  screenContainer.appendChild(actionButtonsContainer)

  const backButtonElement = ownerDocument.createElement('button')
  backButtonElement.type = 'button'
  backButtonElement.className = 'bt-remove-topics-screen-back-button bt-themed-back-button'
  backButtonElement.textContent = BACK_BUTTON_LABEL_TEXT
  const handleBackButtonClick = function handleBackButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onAllRemovalsCompleted === 'function') {
      eventCallbacks.onAllRemovalsCompleted()
    }
  }
  backButtonElement.addEventListener('click', handleBackButtonClick)
  actionButtonsContainer.appendChild(backButtonElement)

  let activeConfirmationContainer = null

  function closeActiveConfirmation() {
    if (activeConfirmationContainer) {
      activeConfirmationContainer.remove()
      activeConfirmationContainer = null
    }
  }

  function openConfirmationForTopic(targetTopic) {
    closeActiveConfirmation()
    const confirmationContainer = ownerDocument.createElement('div')
    confirmationContainer.className = 'bt-remove-topics-screen-confirmation bt-fixed-bottom-action-bar'

    const confirmationMessageElement = ownerDocument.createElement('p')
    confirmationMessageElement.className = 'bt-remove-topics-screen-confirmation-message'
    confirmationMessageElement.textContent = buildConfirmationMessageForTopicName(
      targetTopic.name, (applicationState.userEntries || []).filter((oneEntry) => oneEntry.topicName === targetTopic.name).length
    )
    confirmationContainer.appendChild(confirmationMessageElement)

    const confirmYesButton = ownerDocument.createElement('button')
    confirmYesButton.type = 'button'
    confirmYesButton.className = 'bt-remove-topics-screen-confirm-yes-button'
    confirmYesButton.textContent = CONFIRM_YES_BUTTON_LABEL_TEXT
    confirmYesButton.addEventListener('click', function handleConfirmYesClick() {
      closeActiveConfirmation()
      if (eventCallbacks && typeof eventCallbacks.onTopicRemovalRequested === 'function') {
        eventCallbacks.onTopicRemovalRequested(targetTopic.id)
      }
    })
    confirmationContainer.appendChild(confirmYesButton)

    const confirmNoButton = ownerDocument.createElement('button')
    confirmNoButton.type = 'button'
    confirmNoButton.className = 'bt-remove-topics-screen-confirm-no-button'
    confirmNoButton.textContent = CONFIRM_NO_BUTTON_LABEL_TEXT
    confirmNoButton.addEventListener('click', closeActiveConfirmation)
    confirmationContainer.appendChild(confirmNoButton)

    screenContainer.insertBefore(confirmationContainer, actionButtonsContainer)
    activeConfirmationContainer = confirmationContainer
  }

  rootElement.appendChild(screenContainer)

  return function cleanupRemoveTopicsScreen() {
    backButtonElement.removeEventListener('click', handleBackButtonClick)
    for (const oneRegistration of registeredButtonHandlers) {
      oneRegistration.element.removeEventListener('click', oneRegistration.handler)
    }
    closeActiveConfirmation()
    rootElement.replaceChildren()
  }
}
