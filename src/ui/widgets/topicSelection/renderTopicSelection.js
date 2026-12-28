// Pop-up to choose which topics a view includes: one switch for each. Closing it
// in any way keeps what was switched.
//
// Signature: renderTopicSelection(rootElement, { topicNames, hiddenTopicNames }, eventCallbacks)
//   eventCallbacks: { onDone(hiddenTopicNames) }

export function renderTopicSelection(rootElement, { topicNames, hiddenTopicNames }, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const hiddenNames = new Set(hiddenTopicNames)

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
  for (const oneName of topicNames) {
    const topicRow = appendElement(listElement, 'div', 'bt-topic-selection-row')
    appendElement(topicRow, 'span', 'bt-topic-selection-name', oneName)
    const topicSwitch = appendElement(topicRow, 'button', 'bt-cycle-settings-switch')
    topicSwitch.setAttribute('role', 'switch')
    topicSwitch.setAttribute('aria-label', oneName)
    topicSwitch.setAttribute('aria-checked', String(!hiddenNames.has(oneName)))
    topicSwitch.addEventListener('click', function switchTopic() {
      if (!hiddenNames.delete(oneName)) hiddenNames.add(oneName)
      topicSwitch.setAttribute('aria-checked', String(!hiddenNames.has(oneName)))
    })
  }

  function finishSelection() {
    selectionElement.remove()
    eventCallbacks.onDone([...hiddenNames].sort())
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
