// A typed temperature with the app's own number pad below it. No native input,
// so the phone's keyboard never sees it. The keys are pictures with random names,
// like those of the secure keyboard.
//
// Signature: renderTemperaturePad(rootElement, { enteredText, unit }, { onTextChanged(enteredText) })
// Returns a function that removes it.

import { createPictureKeys } from '../../../secureInput/createPictureKeys.js'

const CHARACTERS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0']
const LONGEST_TEXT = 6

export function renderTemperaturePad(rootElement, { enteredText, unit }, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  let shownText = enteredText

  const padElement = ownerDocument.createElement('div')
  padElement.className = 'bt-temperature-pad'
  rootElement.appendChild(padElement)
  const valueElement = ownerDocument.createElement('p')
  valueElement.className = 'bt-temperature-pad-value'
  valueElement.setAttribute('role', 'status')
  padElement.appendChild(valueElement)
  const keysElement = ownerDocument.createElement('div')
  keysElement.className = 'bt-temperature-pad-keys'
  padElement.appendChild(keysElement)

  function showText() { valueElement.textContent = (shownText || '–') + ' °' + unit }

  function changeText(changedText) {
    shownText = changedText
    showText()
    eventCallbacks.onTextChanged(shownText)
  }
  const pictureKeys = createPictureKeys(keysElement, function typeCharacter(character) {
    const isAllowed = shownText.length < LONGEST_TEXT && !(character === '.' && shownText.includes('.'))
    changeText(isAllowed ? shownText + character : shownText)
  })
  for (const oneCharacter of CHARACTERS) keysElement.appendChild(pictureKeys.buildKey(oneCharacter, 'bt-temperature-pad-key'))
  const deleteButton = ownerDocument.createElement('button')
  deleteButton.type = 'button'
  deleteButton.className = 'bt-temperature-pad-key'
  deleteButton.textContent = '⌫'
  deleteButton.setAttribute('aria-label', 'Delete')
  deleteButton.addEventListener('click', () => changeText(shownText.slice(0, -1)))
  keysElement.appendChild(deleteButton)
  pictureKeys.paintKeys()
  showText()

  return function removeTemperaturePad() {
    pictureKeys.destroy()
    padElement.remove()
  }
}
