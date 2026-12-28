// Pop-up to choose which topics a view includes: one switch for each. Closing it
// in any way keeps what was switched.
//
// Signature: renderTopicSelection(rootElement, { topics, hiddenTopicIds }, eventCallbacks)
//   topics: [{ topicId, topicName }]
//   eventCallbacks: { onDone(hiddenTopicIds) }

export function renderTopicSelection(rootElement, { topics, hiddenTopicIds }, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const hiddenIds = new Set(hiddenTopicIds)

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const selectionElement = appendElement(rootElement, 'div', 'bt-topic-selection bt-pop-up')
  const cardElement = appendElement(selectionElement, 'div', 'bt-topic-selection-card bt-pop-up-card')
  cardElement.setAttribute('role', 'dialog')
  cardElement.setAttribute('aria-modal', 'true')
  cardElement.setAttribute('aria-label', 'Topics to show')
  appendElement(cardElement, 'h3', 'bt-topic-selection-title', 'Topics to show')
  appendElement(cardElement, 'p', 'bt-topic-selection-note', 'In My Cycle: for each day, each cycle and each phase. Your entries stay as they are.')

  const listElement = appendElement(cardElement, 'div', 'bt-topic-selection-list bt-scrolling-content')
  for (const { topicId, topicName } of topics) {
    const topicRow = appendElement(listElement, 'div', 'bt-topic-selection-row')
    appendElement(topicRow, 'span', 'bt-topic-selection-name', topicName)
    const topicSwitch = appendElement(topicRow, 'button', 'bt-cycle-settings-switch')
    topicSwitch.setAttribute('role', 'switch')
    topicSwitch.setAttribute('aria-label', topicName)
    topicSwitch.setAttribute('aria-checked', String(!hiddenIds.has(topicId)))
    topicSwitch.addEventListener('click', function switchTopic() {
      if (!hiddenIds.delete(topicId)) hiddenIds.add(topicId)
      topicSwitch.setAttribute('aria-checked', String(!hiddenIds.has(topicId)))
    })
  }

  function finishSelection() {
    selectionElement.remove()
    eventCallbacks.onDone([...hiddenIds].sort())
  }
  const actionBar = appendElement(cardElement, 'div', 'bt-fixed-bottom-action-bar')
  const doneButton = appendElement(actionBar, 'button', 'bt-topic-selection-done-button', 'Done')
  doneButton.addEventListener('click', finishSelection)
  selectionElement.addEventListener('click', (clickEvent) => {
    if (clickEvent.target === selectionElement) finishSelection()
  })
  selectionElement.addEventListener('keydown', (keyEvent) => {
    if (keyEvent.key === 'Escape') finishSelection()
  })
  doneButton.focus({ preventScroll: true })
}
