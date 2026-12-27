// How strong a new passcode is, in four steps and a word, with a tip. Only to
// help: it never blocks. Shown from the shortest allowed length on, since a
// shorter one can't be used.
//
// Signature: renderPasscodeStrengthMeter(parentElement, { shortestLength })
// Returns { rootElement, showPasscode(passcode) }.

import { estimatePasscodeStrength } from '../../../security/estimatePasscodeStrength.js'

const STRENGTH_NAMES = { weak: 'Weak', fair: 'Fair', good: 'Good', strong: 'Strong' }
const TIP_TEXT = 'Longer is stronger. Several random words are easy to remember and hard to guess.'

export function renderPasscodeStrengthMeter(parentElement, { shortestLength }) {
  function appendElement(containerElement, tagName, className, textContent = '') {
    const createdElement = parentElement.ownerDocument.createElement(tagName)
    createdElement.className = className
    createdElement.textContent = textContent
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const meterElement = appendElement(parentElement, 'div', 'bt-passcode-strength-meter')
  const levelElement = appendElement(meterElement, 'div', 'bt-passcode-strength-meter-level')
  const stepsElement = appendElement(levelElement, 'span', 'bt-passcode-strength-meter-steps')
  const strengths = Object.keys(STRENGTH_NAMES)
  const stepElements = strengths.map(() => appendElement(stepsElement, 'span', 'bt-passcode-strength-meter-step'))
  const nameElement = appendElement(levelElement, 'span', 'bt-passcode-strength-meter-name')
  nameElement.setAttribute('role', 'status')
  appendElement(meterElement, 'p', 'bt-passcode-strength-meter-tip', TIP_TEXT)

  function showPasscode(passcode) {
    const strength = passcode.length >= shortestLength ? estimatePasscodeStrength(passcode) : null
    nameElement.textContent = strength ? STRENGTH_NAMES[strength] : ''
    stepElements.forEach((oneStep, stepIndex) => {
      oneStep.classList.toggle('bt-passcode-strength-meter-step--reached', stepIndex <= strengths.indexOf(strength))
    })
  }
  return { rootElement: meterElement, showPasscode }
}
