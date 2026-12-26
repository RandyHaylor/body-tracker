// Asked after a period that came much earlier or later than usual was added:
// "Was this cycle unusual?" The period stays either way.
//
// Signature: renderUnusualCycleQuestion(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycleToAskAbout: { periodStartDate, lengthDays, usualLengthDays } }
//   eventCallbacks:   { onAnswered(isUnusual) }

export function renderUnusualCycleQuestion(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const { lengthDays, usualLengthDays } = applicationState.cycleToAskAbout

  const questionElement = ownerDocument.createElement('div')
  questionElement.className = 'bt-period-question-wizard'
  questionElement.setAttribute('role', 'dialog')
  questionElement.setAttribute('aria-modal', 'true')
  questionElement.setAttribute('aria-label', 'Was this cycle unusual?')
  rootElement.appendChild(questionElement)

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const cardElement = appendElement(questionElement, 'div', 'bt-period-question-wizard-card')
  appendElement(cardElement, 'h2', 'bt-cycle-setup-question-title', 'Was this cycle unusual?')
  appendElement(cardElement, 'p', 'bt-cycle-setup-help',
    'It was ' + lengthDays + ' days, ' + (lengthDays > usualLengthDays ? 'longer' : 'shorter') + ' than your usual ' + usualLengthDays
      + '. If it was unusual, it is left out of averages and predictions. You can change this later in My Cycle.')
  const buttonRow = appendElement(cardElement, 'div', 'bt-period-question-wizard-button-row')
  appendElement(buttonRow, 'button', 'bt-cycle-setup-not-sure-button', 'No').addEventListener('click', () => eventCallbacks.onAnswered(false))
  appendElement(buttonRow, 'button', 'bt-cycle-setup-forward-button', 'Yes').addEventListener('click', () => eventCallbacks.onAnswered(true))

  return function cleanupUnusualCycleQuestion() {
    questionElement.remove()
  }
}
