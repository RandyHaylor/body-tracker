// Asked after a period that came much earlier or later than usual was added:
// whether that length was unusual (user, 2026-12-27). The period stays either way.
//
// Signature: renderUnusualCycleQuestion(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycleToAskAbout: { periodStartDate, lengthDays } }
//   eventCallbacks:   { onAnswered(isUnusual) }

export function renderUnusualCycleQuestion(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const { lengthDays } = applicationState.cycleToAskAbout
  const questionText = 'This cycle was ' + lengthDays + ' days. Was that an unusual length for you?'

  const questionElement = ownerDocument.createElement('div')
  questionElement.className = 'bt-period-question-wizard bt-pop-up'
  questionElement.setAttribute('role', 'dialog')
  questionElement.setAttribute('aria-modal', 'true')
  questionElement.setAttribute('aria-label', questionText)
  rootElement.appendChild(questionElement)

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const cardElement = appendElement(questionElement, 'div', 'bt-period-question-wizard-card bt-pop-up-card')
  const contentElement = appendElement(cardElement, 'div', 'bt-period-question-wizard-content bt-scrolling-content')
  appendElement(contentElement, 'h2', 'bt-cycle-setup-question-title', questionText)
  appendElement(contentElement, 'p', 'bt-cycle-setup-help', '(Yes will exclude this cycle length from your estimates)')
  const buttonRow = appendElement(cardElement, 'div', 'bt-fixed-bottom-action-bar bt-period-question-wizard-button-row')
  appendElement(buttonRow, 'button', 'bt-cycle-setup-not-sure-button', 'No').addEventListener('click', () => eventCallbacks.onAnswered(false))
  appendElement(buttonRow, 'button', 'bt-cycle-setup-forward-button', 'Yes').addEventListener('click', () => eventCallbacks.onAnswered(true))

  return function cleanupUnusualCycleQuestion() {
    questionElement.remove()
  }
}
