// Plays a tutorial made of steps (see src/tutorials/README.md): bubbles to tap
// through, and questions whose answers lead to another step or ask the app to
// do something.
//
// Signature: renderTutorialScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { tutorial, startStepId? }
//   eventCallbacks:   { onActionRequested(action) }
// Returns a cleanup function.

import { renderBouncingBubble } from '../../widgets/bouncingBubble/renderBouncingBubble.js'
import { fillTextWithCycleWordmark } from '../../widgets/cycleWordmark/fillTextWithCycleWordmark.js'

const TUTORIAL_BUBBLE_SIZE_PX = 260
const TUTORIAL_BUBBLE_COLOR = 'var(--color-accent)'

export function renderTutorialScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const { steps } = applicationState.tutorial
  let cleanupBubble = null

  rootElement.replaceChildren()
  rootElement.classList.add('bt-tutorial-screen-shell')

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  function clearStep() {
    if (cleanupBubble) cleanupBubble()
    cleanupBubble = null
    rootElement.replaceChildren()
  }

  function showBubble(containerElement, step, stepIndex) {
    const bubbleHostElement = appendElement(containerElement, 'div', 'bt-tutorial-screen-bubble-host')
    cleanupBubble = renderBouncingBubble(bubbleHostElement, {
      greetingText: step.text,
      useCompactLayout: stepIndex > 0,
      bubbleSizePx: TUTORIAL_BUBBLE_SIZE_PX,
      bubbleColorHex: TUTORIAL_BUBBLE_COLOR
    }, {
      onBubblePopped() { showStep(stepIndex + 1) }
    })
  }

  function showQuestion(containerElement, step) {
    const cardElement = appendElement(containerElement, 'div', 'bt-tutorial-screen-question')
    fillTextWithCycleWordmark(appendElement(cardElement, 'h2', 'bt-tutorial-screen-question-title'), step.title)
    if (step.text) appendElement(cardElement, 'p', 'bt-tutorial-screen-question-text', step.text)
    if (step.points) {
      const pointList = appendElement(cardElement, 'ul', 'bt-tutorial-screen-question-points')
      for (const onePoint of step.points) appendElement(pointList, 'li', '', onePoint)
    }
    // Long questions scroll; the answers stay where they are.
    containerElement.classList.add('bt-scrolling-content')
    const actionBar = appendElement(rootElement, 'div', 'bt-tutorial-screen-choices bt-fixed-bottom-action-bar')
    step.choices.forEach(({ label, goTo, action }, choiceIndex) => {
      const choiceButton = appendElement(actionBar, 'button',
        'bt-tutorial-screen-choice-button' + (choiceIndex === 0 ? ' bt-tutorial-screen-choice-button--main' : ''), label)
      choiceButton.addEventListener('click', function answerQuestion() {
        if (goTo) showStep(steps.findIndex((oneStep) => oneStep.id === goTo))
        else eventCallbacks.onActionRequested(action)
      })
    })
  }

  function showStep(stepIndex) {
    clearStep()
    const step = steps[stepIndex]
    const containerElement = appendElement(rootElement, 'div', 'bt-tutorial-screen-container')
    if (step.kind === 'bubble') showBubble(containerElement, step, stepIndex)
    else showQuestion(containerElement, step)
  }

  const { startStepId } = applicationState
  showStep(startStepId ? steps.findIndex((oneStep) => oneStep.id === startStepId) : 0)

  return function cleanupTutorialScreen() {
    clearStep()
    rootElement.classList.remove('bt-tutorial-screen-shell')
  }
}
