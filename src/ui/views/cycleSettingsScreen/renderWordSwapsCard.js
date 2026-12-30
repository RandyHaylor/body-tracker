// The person's own words for the parts of the cycle (user, 2026-12-29), typed on the app's
// keyboard. A word counts as soon as the person is done with the fields; nothing on the
// screen is drawn anew for it, so a tap on something else is never lost.
//
// Signature: renderWordSwapsCard(cardElement, cycle, { onWordSwapsChanged(wordSwaps) })
// Returns { secureFields, saveTypedWords(), cleanupWordSwaps() }.

import { changeWordSwap } from '../../../cycles/changeWordSwap.js'
import { getActiveSecureFieldRegistration, subscribeToActiveSecureFieldChanges } from '../../../secureInput/secureInputActiveFieldRegistry.js'
import { renderSecureVisibleTextField } from '../../../secureInput/renderSecureVisibleTextField.js'

const SWAPPED_WORDS = [
  ['spotting', 'Spotting'], ['period', 'Period'], ['flow', 'Flow'], ['menstrualCramp', 'Cramps'], ['follicular', 'Follicular'], ['luteal', 'Luteal'], ['ovulation', 'Ovulation']
]
const LONGEST_WORD_LENGTH = 8

export function renderWordSwapsCard(cardElement, cycle, { onWordSwapsChanged }) {
  const ownerDocument = cardElement.ownerDocument
  let wordSwaps = cycle.wordSwaps || {}
  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }
  appendElement(cardElement, 'p', 'bt-cycle-overview-note', 'Show your own words instead, up to ' + LONGEST_WORD_LENGTH + ' characters. Leave a field empty to keep the normal word.')
  const headingRow = appendElement(cardElement, 'div', 'bt-word-swaps-row bt-word-swaps-row--headings')
  for (const headingText of ['Normal word', 'Shows as', 'Use on exported reports']) appendElement(headingRow, 'span', '', headingText)

  const swapRows = SWAPPED_WORDS.map(function appendSwapRow([wordName, normalWord]) {
    const { text = '', isUsedOnReports = false } = wordSwaps[wordName] || {}
    const rowElement = appendElement(cardElement, 'div', 'bt-word-swaps-row')
    appendElement(rowElement, 'span', '', normalWord)
    let isUsed = isUsedOnReports
    let checkButton = null
    const wordField = renderSecureVisibleTextField(appendElement(rowElement, 'div', 'bt-word-swaps-field'), {
      placeholder: normalWord, fontSize: '0.95rem',
      onContentChanged() {
        if (!checkButton) return
        // One that is too long goes back to what fits.
        if ([...wordField.readBufferedContent()].length > LONGEST_WORD_LENGTH) wordField.fieldRegistration.deleteLastCharacter()
        else showCheck()
      }
    })
    if (text) wordField.fieldRegistration.appendCharacter(text)
    checkButton = appendElement(rowElement, 'button', 'bt-word-swaps-check')
    checkButton.setAttribute('role', 'checkbox')
    checkButton.setAttribute('aria-label', 'Use the word for ' + normalWord + ' on exported reports')
    checkButton.addEventListener('click', function changeUseOnReports() {
      isUsed = !isUsed
      showCheck()
      saveTypedWords()
    })
    const readWord = () => wordField.readBufferedContent().trim()
    function showCheck() {
      checkButton.disabled = readWord() === ''
      checkButton.setAttribute('aria-checked', String(isUsed && !checkButton.disabled))
      checkButton.textContent = isUsed && !checkButton.disabled ? '✓' : ''
    }
    showCheck()
    return { wordName, wordField, readSwap: () => ({ text: readWord(), isUsedOnReports: isUsed }) }
  })

  function saveTypedWords() {
    const typedSwaps = swapRows.reduce((changedSwaps, { wordName, readSwap }) => changeWordSwap(changedSwaps, wordName, readSwap()), wordSwaps)
    const describeSwaps = (oneSwaps) => JSON.stringify(SWAPPED_WORDS.map(([wordName]) => oneSwaps[wordName] || null))
    if (describeSwaps(typedSwaps) === describeSwaps(wordSwaps)) return
    wordSwaps = typedSwaps
    onWordSwapsChanged(wordSwaps)
  }
  const secureFields = swapRows.map(({ wordField }) => wordField)
  const unsubscribeFromActiveField = subscribeToActiveSecureFieldChanges(function saveWhenDone() {
    if (!secureFields.some(({ fieldRegistration }) => fieldRegistration === getActiveSecureFieldRegistration())) saveTypedWords()
  })
  // With the phone's own keyboard.
  cardElement.addEventListener('focusout', (focusEvent) => { if (!cardElement.contains(focusEvent.relatedTarget)) saveTypedWords() })
  return {
    secureFields,
    saveTypedWords,
    cleanupWordSwaps() {
      unsubscribeFromActiveField()
      for (const oneField of secureFields) oneField.destroy()
    }
  }
}
