// Types one number, such as an hour. No native input, so the phone's keyboard
// never sees it, and the digits are pictures with random names, like the keys of
// the secure keyboard. It closes by itself once no other digit can follow.
//
// Signature: openNumberPopOver(rootElement, numberOptions, eventCallbacks)
//   numberOptions:  { titleText, shownText: the number there is now,
//                     lowestNumber, highestNumber, problemText: for any other number }
//   eventCallbacks: { onNumberChosen(chosenNumber), onClosed() }

import { createPictureKeys } from '../../../secureInput/createPictureKeys.js'
import { renderSetValuePopOver } from './renderSetValuePopOver.js'

const KEY_CLASS_NAME = 'bt-set-value-pop-over-key'

export function openNumberPopOver(rootElement, { titleText, shownText, lowestNumber, highestNumber, problemText }, eventCallbacks) {
  const digitCount = String(highestNumber).length
  let typedDigits = ''

  const { bodyElement, showNote, closePopOver } = renderSetValuePopOver(rootElement, { titleText, hasOkButton: true }, {
    onAccepted: acceptNumber,
    onClosed() {
      pictureKeys.destroy()
      eventCallbacks.onClosed()
    }
  })
  showNote(shownText, true)

  const checkWhetherIsPossible = () => typedDigits !== '' && Number(typedDigits) >= lowestNumber && Number(typedDigits) <= highestNumber
  function acceptNumber() {
    if (typedDigits !== '' && !checkWhetherIsPossible()) {
      showNote(problemText, true)
      typedDigits = ''
      return
    }
    if (typedDigits !== '') eventCallbacks.onNumberChosen(Number(typedDigits))
    closePopOver()
  }

  const keysElement = rootElement.ownerDocument.createElement('div')
  keysElement.className = 'bt-set-value-pop-over-keys'
  bodyElement.appendChild(keysElement)
  const pictureKeys = createPictureKeys(keysElement, function typeDigit(digit) {
    // A digit that does not fit any more starts over.
    const startsOver = typedDigits.length >= digitCount || (digitCount === 2 && Number(typedDigits + digit) > highestNumber)
    typedDigits = startsOver ? digit : typedDigits + digit
    showNote(typedDigits, true)
    const isComplete = typedDigits.length === digitCount || (digitCount === 2 && Number(typedDigits) * 10 > highestNumber)
    if (isComplete && checkWhetherIsPossible()) acceptNumber()
  })
  for (const digit of '1234567890') keysElement.appendChild(pictureKeys.buildKey(digit, KEY_CLASS_NAME))
  const deleteButton = rootElement.ownerDocument.createElement('button')
  deleteButton.type = 'button'
  deleteButton.className = KEY_CLASS_NAME
  deleteButton.textContent = '⌫'
  deleteButton.setAttribute('aria-label', 'Delete')
  deleteButton.addEventListener('click', function deleteLastDigit() {
    typedDigits = typedDigits.slice(0, -1)
    showNote(typedDigits || '--', true)
  })
  keysElement.appendChild(deleteButton)
  pictureKeys.paintKeys()
}
