// A window with one question about the person's data. It can come unexpectedly,
// and one question can follow another. So nothing answers it by accident:
//   - a tap beside it and Escape do nothing
//   - it takes no answer right after it opens, and no press that began then: that
//     is the second tap on the question before it
//   - Enter that is held down does not count, and the focus starts on the question
//   - only the first answer counts, unless it did not work
//
// Signature: renderQuestionWindow(rootElement, windowState, eventCallbacks)
//   windowState:    { titleText, explanationText, countText? (like '1 of 3'),
//                     buttons: [{ answer, text, noteText?: a second line, look: 'main' | 'danger' | 'quiet',
//                                 isWide? (has a row of its own) }],
//                     field?: { placeholder, isMasked, answer: which one needs it,
//                               neededText?: what must be typed },
//                     checkText?: a box to tick, ticked from the start }
//   eventCallbacks: { onAnswered(answer, { fieldText, isChecked }) }
//     It can return a promise. Until then the buttons are off. If that gives a
//     problem (see describeTaskProblem.js), the window says so and takes an answer again.
// Returns { recordElement (for what the question is about), updateScrollHint() (to
// call once that is filled), removeWindow() }.

import { appendTypeToConfirmLine } from '../typeToConfirmLine/appendTypeToConfirmLine.js'
import { logProblem } from '../../../logging/logProblem.js'
import { renderSecureKeyboardForFields } from '../../../secureInput/renderSecureKeyboardForFields.js'
import { renderSecureMaskedPasswordField } from '../../../secureInput/renderSecureMaskedPasswordField.js'
import { renderSecureVisibleTextField } from '../../../secureInput/renderSecureVisibleTextField.js'
import { describeTaskProblem } from './describeTaskProblem.js'

const LOCKED_MILLISECONDS = 700
const WORKING_TEXT = 'One moment…'
const CLASS_NAME_BY_LOOK = {
  main: 'bt-cycle-setup-forward-button',
  danger: 'bt-cycle-setup-forward-button bt-question-window-button--danger',
  quiet: 'bt-cycle-setup-not-sure-button bt-question-window-button--quiet'
}

let openedWindowCount = 0

export function renderQuestionWindow(rootElement, { titleText, explanationText, countText, buttons, field, checkText }, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const formerlyFocusedElement = ownerDocument.activeElement
  const openedAt = performance.now()
  openedWindowCount += 1
  const idPrefix = 'bt-question-window-' + openedWindowCount + '-'

  function appendElement(parentElement, tagName, className, textContent, idEnding) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (idEnding) createdElement.id = idPrefix + idEnding
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const windowElement = appendElement(rootElement, 'div', 'bt-question-window bt-pop-up')
  windowElement.setAttribute('role', 'dialog')
  windowElement.setAttribute('aria-modal', 'true')
  windowElement.setAttribute('aria-labelledby', idPrefix + 'title' + (countText ? ' ' + idPrefix + 'count' : ''))
  windowElement.setAttribute('aria-describedby', idPrefix + 'explanation ' + idPrefix + 'record')
  windowElement.tabIndex = -1

  const cardElement = appendElement(windowElement, 'div', 'bt-question-window-card bt-pop-up-card')
  const headerElement = appendElement(cardElement, 'div', 'bt-question-window-header')
  appendElement(headerElement, 'h2', 'bt-question-window-title', titleText, 'title')
  if (countText) appendElement(headerElement, 'p', 'bt-question-window-count', countText, 'count')
  const contentElement = appendElement(cardElement, 'div', 'bt-question-window-content bt-scrolling-content')
  appendElement(contentElement, 'p', 'bt-question-window-explanation', explanationText, 'explanation')
  const recordElement = appendElement(contentElement, 'div', 'bt-question-window-record', undefined, 'record')

  let textField = null
  if (field) {
    windowElement.classList.add('bt-question-window--with-field')
    if (field.neededText) appendTypeToConfirmLine(contentElement, field.neededText)
    const renderField = field.isMasked ? renderSecureMaskedPasswordField : renderSecureVisibleTextField
    textField = renderField(appendElement(contentElement, 'div', 'bt-question-window-field'), {
      placeholder: field.placeholder, onContentChanged() { updateButtons() },
      onReturnPressed: () => answerButtons[buttons.findIndex(({ answer }) => answer === field.answer)].click()
    })
  }
  const readFieldText = () => (textField ? textField.readBufferedContent() : '')
  let checkboxElement = null
  if (checkText) {
    const labelElement = appendElement(contentElement, 'label', 'bt-question-window-check')
    const boxElement = ownerDocument.createElement('input')
    boxElement.type = 'checkbox'
    boxElement.checked = true
    labelElement.appendChild(boxElement)
    checkboxElement = boxElement
    appendElement(labelElement, 'span', '', checkText)
  }
  const statusElement = appendElement(contentElement, 'p', 'bt-question-window-status', '')
  statusElement.setAttribute('role', 'status')
  const actionBar = appendElement(cardElement, 'div', 'bt-question-window-buttons bt-fixed-bottom-action-bar')

  let isAnswered = false
  let isWorking = false
  // When the press began that a click ends. Screen readers click without one.
  let pressStartedAt = null
  const notePressStart = () => { pressStartedAt = performance.now() }

  function checkWhetherFieldIsFilled() {
    const fieldText = readFieldText()
    return field.neededText ? fieldText.trim().toLowerCase() === field.neededText : fieldText.length > 0
  }
  function updateButtons() {
    buttons.forEach(({ answer }, buttonIndex) => {
      answerButtons[buttonIndex].disabled = isWorking || Boolean(field && field.answer === answer && !checkWhetherFieldIsFilled())
    })
  }
  function showStatus(statusText, isProblem) {
    statusElement.classList.toggle('bt-question-window-status--problem', isProblem)
    statusElement.textContent = statusText
    updateScrollHint()
    if (statusText && typeof statusElement.scrollIntoView === 'function') statusElement.scrollIntoView({ block: 'nearest' })
  }

  async function waitForResult(runningTask) {
    isWorking = true
    // The buttons go off, and with them the focus on one.
    windowElement.focus({ preventScroll: true })
    updateButtons()
    showStatus(WORKING_TEXT, false)
    let problemName = null
    try {
      problemName = await runningTask
    } catch (taskError) {
      logProblem('The answer could not be carried out', taskError)
      problemName = 'failed'
    }
    if (!problemName || !windowElement.isConnected) return
    isWorking = false
    isAnswered = false
    if (field?.isMasked) textField.clearBuffer()
    updateButtons()
    showStatus(describeTaskProblem(problemName), true)
  }

  function giveAnswer(answer) {
    const decidingTime = pressStartedAt ?? performance.now()
    pressStartedAt = null
    if (isAnswered || decidingTime - openedAt < LOCKED_MILLISECONDS) return
    isAnswered = true
    const runningTask = eventCallbacks.onAnswered(answer, { fieldText: readFieldText(), isChecked: Boolean(checkboxElement?.checked) })
    if (typeof runningTask?.then === 'function') waitForResult(runningTask)
  }
  const answerButtons = buttons.map(function appendAnswerButton({ answer, text, noteText, look, isWide }) {
    const answerButton = appendElement(actionBar, 'button', CLASS_NAME_BY_LOOK[look] + (isWide ? ' bt-question-window-button--wide' : ''), text)
    if (noteText) appendElement(answerButton, 'span', 'bt-question-window-button-note', noteText)
    answerButton.addEventListener('pointerdown', notePressStart)
    answerButton.addEventListener('click', () => giveAnswer(answer))
    return answerButton
  })
  updateButtons()

  // Tab goes around in the window and never reaches the screen behind it.
  const listFocusableElements = () => (contentElement.tabIndex === 0 ? [contentElement] : [])
    .concat([...windowElement.querySelectorAll('button, input')].filter((oneElement) => !oneElement.disabled && oneElement.tabIndex >= 0))
  function moveFocusWithinWindow(keyEvent) {
    const focusableElements = listFocusableElements()
    const [firstElement, lastElement] = [focusableElements[0], focusableElements.at(-1)]
    const { activeElement } = ownerDocument
    if (keyEvent.shiftKey ? activeElement === firstElement || activeElement === windowElement : activeElement === lastElement) {
      keyEvent.preventDefault()
      const nextElement = keyEvent.shiftKey ? lastElement : firstElement
      nextElement?.focus()
    }
  }
  windowElement.addEventListener('keydown', function handleKey(keyEvent) {
    if (keyEvent.key === 'Tab') moveFocusWithinWindow(keyEvent)
    if (!actionBar.contains(keyEvent.target) || (keyEvent.key !== 'Enter' && keyEvent.key !== ' ')) return
    if (keyEvent.repeat) keyEvent.preventDefault()
    else notePressStart()
  })

  function updateScrollHint() {
    const { scrollHeight, clientHeight, scrollTop } = contentElement
    if (scrollHeight > clientHeight) {
      contentElement.tabIndex = 0
      contentElement.setAttribute('role', 'group')
      contentElement.setAttribute('aria-labelledby', idPrefix + 'title')
    } else {
      for (const attributeName of ['tabindex', 'role', 'aria-labelledby']) contentElement.removeAttribute(attributeName)
    }
    contentElement.classList.toggle('bt-question-window-content--more-below', scrollHeight - clientHeight - scrollTop > 1)
  }
  contentElement.addEventListener('scroll', updateScrollHint)
  ownerDocument.defaultView.addEventListener('resize', updateScrollHint)
  const removeKeyboard = textField && renderSecureKeyboardForFields(windowElement, [textField])

  windowElement.focus({ preventScroll: true })
  updateScrollHint()

  return {
    recordElement,
    updateScrollHint,
    removeWindow() {
      if (!windowElement.isConnected) return
      ownerDocument.defaultView.removeEventListener('resize', updateScrollHint)
      const hadFocus = windowElement.contains(ownerDocument.activeElement)
      if (textField) {
        removeKeyboard()
        textField.destroy()
      }
      windowElement.remove()
      if (hadFocus && formerlyFocusedElement?.isConnected) formerlyFocusedElement.focus({ preventScroll: true })
    }
  }
}
