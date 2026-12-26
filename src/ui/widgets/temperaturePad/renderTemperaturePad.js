// A typed temperature with the app's own number pad below it. No native input,
// so the phone's keyboard never sees it.
//
// Signature: renderTemperaturePad(rootElement, { enteredText, unit }, { onTextChanged(enteredText) })
// Returns a function that removes it.

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫']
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

  for (const oneKey of KEYPAD_KEYS) {
    const keyButton = ownerDocument.createElement('button')
    keyButton.type = 'button'
    keyButton.className = 'bt-temperature-pad-key'
    keyButton.textContent = oneKey
    keyButton.setAttribute('data-keypad-key', oneKey)
    if (oneKey === '⌫') keyButton.setAttribute('aria-label', 'Delete')
    keyButton.addEventListener('click', function pressKey() {
      if (oneKey === '⌫') shownText = shownText.slice(0, -1)
      else if (shownText.length < LONGEST_TEXT && !(oneKey === '.' && shownText.includes('.'))) shownText += oneKey
      showText()
      eventCallbacks.onTextChanged(shownText)
    })
    keysElement.appendChild(keyButton)
  }
  showText()

  return function removeTemperaturePad() {
    padElement.remove()
  }
}
