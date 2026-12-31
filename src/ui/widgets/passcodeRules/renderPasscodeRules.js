// The two rules for a new passcode, and which of them are met. When it is refused,
// the second one says why and what to do.
//
// Signature: renderPasscodeRules(parentElement, { shortestLength, secretName: 'passcode' or 'password' })
// Returns { rootElement, showResult({ isLongEnough, commonnessState, problemName }) }.
//   commonnessState: 'open' (not checked yet), 'met', 'refused' with a
//                    problemName from createPasscodeProblemFinder.js, or
//                    'unavailable' (the check could not be loaded)

const MARKS = { open: '○', met: '✓', refused: '✕', unavailable: '✕' }
const SPOKEN_MARKS = { open: 'Not met yet', met: 'Met', refused: 'Refused', unavailable: 'Not available' }
const NOT_COMMON_TEXT = 'Not a common password or pattern'
const REASON_TEXTS = {
  commonPassword: 'This is a common password, or looks like one. Add a word.',
  repetition: 'This only repeats the same characters. Add a word.',
  sequence: 'These are only characters in order. Add a word.',
  keyboardPattern: 'These are only keys next to each other. Add a word.',
  date: 'This is only a date. Add a word.'
}

export function renderPasscodeRules(parentElement, { shortestLength, secretName }) {
  const unavailableText = 'This could not be checked, so no ' + secretName + ' can be created now. Go back and try again.'
  function appendElement(containerElement, className) {
    const createdElement = parentElement.ownerDocument.createElement(containerElement === parentElement ? 'div' : 'span')
    createdElement.className = className
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const rulesElement = appendElement(parentElement, 'bt-passcode-rules')

  function appendRule() {
    const ruleElement = appendElement(rulesElement, 'bt-passcode-rules-rule')
    // Read out when it changes, not with every key.
    ruleElement.setAttribute('role', 'status')
    const markElement = appendElement(ruleElement, 'bt-passcode-rules-mark')
    markElement.setAttribute('role', 'img')
    const textElement = appendElement(ruleElement, 'bt-passcode-rules-text')
    return function showRule(ruleState, ruleText) {
      if (ruleElement.dataset.state === ruleState && textElement.textContent === ruleText) return
      ruleElement.dataset.state = ruleState
      markElement.textContent = MARKS[ruleState]
      markElement.setAttribute('aria-label', SPOKEN_MARKS[ruleState])
      textElement.textContent = ruleText
    }
  }
  const showLengthRule = appendRule()
  const showCommonnessRule = appendRule()

  function showResult({ isLongEnough, commonnessState, problemName }) {
    showLengthRule(isLongEnough ? 'met' : 'open', 'At least ' + shortestLength + ' characters')
    showCommonnessRule(commonnessState, { refused: REASON_TEXTS[problemName], unavailable: unavailableText }[commonnessState] || NOT_COMMON_TEXT)
  }
  showResult({ isLongEnough: false, commonnessState: 'open' })
  return { rootElement: rulesElement, showResult }
}
