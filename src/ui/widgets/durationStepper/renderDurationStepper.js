// A length of time to change with - and + for days, hours and minutes. It never
// leaves its limits.
//
// Signature: renderDurationStepper(parentElement, { minuteCount, lowest, highest },
//                                  { onMinuteCountChanged(minuteCount) })

import { formatMinuteCount } from '../../formatting/formatMinuteCount.js'

const STEPS = [
  { unitName: 'Days', stepName: '1 day', stepMinutes: 1440 },
  { unitName: 'Hours', stepName: '1 hour', stepMinutes: 60 },
  { unitName: 'Minutes', stepName: '5 minutes', stepMinutes: 5 }
]

export function renderDurationStepper(parentElement, { minuteCount, lowest, highest }, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  let shownMinuteCount = minuteCount
  const stepButtons = []

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const stepperElement = appendElement(parentElement, 'div', 'bt-duration-stepper')
  const valueElement = appendElement(stepperElement, 'p', 'bt-duration-stepper-value')
  valueElement.setAttribute('role', 'status')

  function showValue() {
    valueElement.textContent = formatMinuteCount(shownMinuteCount)
    for (const { stepButton, changeInMinutes } of stepButtons) {
      stepButton.disabled = changeInMinutes < 0 ? shownMinuteCount <= lowest : shownMinuteCount >= highest
    }
  }

  const stepsElement = appendElement(stepperElement, 'div', 'bt-duration-stepper-steps')
  for (const { unitName, stepName, stepMinutes } of STEPS) {
    const stepElement = appendElement(stepsElement, 'div', 'bt-duration-stepper-step')
    const appendStepButton = (buttonText, accessibleLabel, changeInMinutes) => {
      const stepButton = appendElement(stepElement, 'button', 'bt-duration-stepper-button', buttonText)
      stepButton.setAttribute('aria-label', accessibleLabel)
      stepButton.addEventListener('click', function changeMinuteCount() {
        shownMinuteCount = Math.min(Math.max(shownMinuteCount + changeInMinutes, lowest), highest)
        showValue()
        eventCallbacks.onMinuteCountChanged(shownMinuteCount)
      })
      stepButtons.push({ stepButton, changeInMinutes })
    }
    appendStepButton('−', stepName + ' less', -stepMinutes)
    appendElement(stepElement, 'span', 'bt-duration-stepper-unit', unitName)
    appendStepButton('+', stepName + ' more', stepMinutes)
  }
  showValue()
}
