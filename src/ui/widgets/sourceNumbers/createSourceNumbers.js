// Small tappable numbers after a claim or prediction, like footnotes. Call once
// each time a screen is drawn, so its numbers start at 1:
//   const appendSourceNumber = createSourceNumbers(panelHostElement)
//   appendSourceNumber(containerElement, explanationId)
// The same explanation keeps the same number. A tap opens renderSourcePanel in
// panelHostElement. The digit is drawn by CSS and is not part of the text:
// "Jan 1" followed by a 1 would read as "Jan 11".

import { readPolicyExplanationById } from '../../../policy/readPolicyExplanationById.js'
import { renderSourcePanel } from './renderSourcePanel.js'

// Moves the last word of the element into a span that does not wrap, so the
// number never ends up alone on the next line.
function findPlaceAfterLastWord(containerElement) {
  const lastNode = containerElement.lastChild
  const lastWordMatch = lastNode && lastNode.nodeType === 3 ? /\S+$/.exec(lastNode.textContent) : null
  if (!lastWordMatch) return containerElement
  lastNode.textContent = lastNode.textContent.slice(0, lastWordMatch.index)
  const wordElement = containerElement.ownerDocument.createElement('span')
  wordElement.className = 'bt-source-number-with-word'
  wordElement.textContent = lastWordMatch[0]
  containerElement.appendChild(wordElement)
  return wordElement
}

export function createSourceNumbers(panelHostElement) {
  const numberedExplanationIds = []

  return function appendSourceNumber(containerElement, explanationId) {
    const policyExplanation = readPolicyExplanationById(explanationId)
    if (!numberedExplanationIds.includes(explanationId)) numberedExplanationIds.push(explanationId)
    const sourceNumber = String(numberedExplanationIds.indexOf(explanationId) + 1)

    const numberButton = containerElement.ownerDocument.createElement('button')
    numberButton.type = 'button'
    numberButton.className = 'bt-source-number'
    numberButton.dataset.sourceNumber = sourceNumber
    numberButton.setAttribute('aria-label', 'Source ' + sourceNumber)
    numberButton.addEventListener('click', function openSourcePanel() {
      renderSourcePanel(panelHostElement, policyExplanation, {
        onClosed() { numberButton.focus({ preventScroll: true }) }
      })
    })
    findPlaceAfterLastWord(containerElement).appendChild(numberButton)
  }
}
