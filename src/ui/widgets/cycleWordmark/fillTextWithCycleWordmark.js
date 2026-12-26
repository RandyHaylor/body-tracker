// Puts a text into an element, with every "{cycle}" in it drawn as the word
// cycle with the moon as its C. Screen readers get the plain text.

import { buildMoonAsLetterCSvgMarkup } from './buildMoonAsLetterCSvgMarkup.js'

export function fillTextWithCycleWordmark(targetElement, textWithPlaceholders) {
  const ownerDocument = targetElement.ownerDocument
  targetElement.replaceChildren()
  textWithPlaceholders.split('{cycle}').forEach((textPart, partIndex) => {
    if (partIndex > 0) {
      const wordmarkElement = ownerDocument.createElement('span')
      wordmarkElement.className = 'bt-cycle-wordmark'
      wordmarkElement.innerHTML = buildMoonAsLetterCSvgMarkup() + 'ycle'
      targetElement.appendChild(wordmarkElement)
    }
    targetElement.appendChild(ownerDocument.createTextNode(textPart))
  })
  targetElement.setAttribute('aria-label', textWithPlaceholders.replaceAll('{cycle}', 'cycle'))
}
