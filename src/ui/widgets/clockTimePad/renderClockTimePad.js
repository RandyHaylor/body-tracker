// A typed clock time with the app's own number pad below it. No native input, so
// the phone's keyboard never sees it. The last two of three or four digits are
// the minutes: 830 is 8:30, 8 is 8:00. AM and PM are there if the user's phone
// writes times that way.
//
// Signature: renderClockTimePad(rootElement, { hourNumber (0-23), minuteNumber }, eventCallbacks)
//   eventCallbacks: { onTimeTyped({ hourNumber, minuteNumber } | null if it is not a time),
//                     onNowChosen(), onDone() }

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK']
const LONGEST_DIGITS = 4
const HOURS_PER_HALF_DAY = 12

export function renderClockTimePad(rootElement, { hourNumber, minuteNumber }, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const usesHalfDays = Boolean(new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12)
  let isAfternoon = hourNumber >= HOURS_PER_HALF_DAY
  let typedDigits = String(usesHalfDays ? (hourNumber % HOURS_PER_HALF_DAY || HOURS_PER_HALF_DAY) : hourNumber)
    + String(minuteNumber).padStart(2, '0')
  // The first digit replaces the time that was there.
  let nextDigitStartsOver = true

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const padElement = appendElement(rootElement, 'div', 'bt-clock-time-pad')
  const valueElement = appendElement(padElement, 'p', 'bt-temperature-pad-value')
  valueElement.setAttribute('role', 'status')
  const keysElement = appendElement(padElement, 'div', 'bt-temperature-pad-keys')

  const splitDigits = () => (typedDigits.length <= 2
    ? [typedDigits, '']
    : [typedDigits.slice(0, -2), typedDigits.slice(-2)])

  function readTypedTime() {
    const [hourDigits, minuteDigits] = splitDigits()
    const [typedHour, typedMinute] = [Number(hourDigits), Number(minuteDigits)]
    if (hourDigits === '' || typedMinute > 59) return null
    if (!usesHalfDays) return typedHour <= 23 ? { hourNumber: typedHour, minuteNumber: typedMinute } : null
    if (typedHour < 1 || typedHour > HOURS_PER_HALF_DAY) return null
    return { hourNumber: typedHour % HOURS_PER_HALF_DAY + (isAfternoon ? HOURS_PER_HALF_DAY : 0), minuteNumber: typedMinute }
  }

  const halfDayButtons = []
  function showTime() {
    const [hourDigits, minuteDigits] = splitDigits()
    valueElement.textContent = (hourDigits || '–') + (minuteDigits ? ':' + minuteDigits : '') + (usesHalfDays ? (isAfternoon ? ' PM' : ' AM') : '')
    halfDayButtons.forEach((oneButton, buttonIndex) => oneButton.setAttribute('aria-pressed', String((buttonIndex === 1) === isAfternoon)))
  }
  function applyChange() {
    showTime()
    eventCallbacks.onTimeTyped(readTypedTime())
  }

  for (const oneKey of KEYPAD_KEYS) {
    const keyButton = appendElement(keysElement, 'button', 'bt-temperature-pad-key', oneKey)
    keyButton.setAttribute('data-keypad-key', oneKey)
    if (oneKey === '⌫') keyButton.setAttribute('aria-label', 'Delete')
    keyButton.addEventListener('click', function pressKey() {
      if (oneKey === 'OK') {
        if (readTypedTime()) eventCallbacks.onDone()
        else valueElement.textContent = 'Type a time, like 830'
        return
      }
      if (oneKey === '⌫') typedDigits = typedDigits.slice(0, -1)
      else if (nextDigitStartsOver) typedDigits = oneKey
      else if (typedDigits.length < LONGEST_DIGITS) typedDigits += oneKey
      nextDigitStartsOver = false
      applyChange()
    })
  }

  const lastRow = appendElement(padElement, 'div', 'bt-clock-time-pad-last-row')
  for (const halfDayName of usesHalfDays ? ['AM', 'PM'] : []) {
    const halfDayButton = appendElement(lastRow, 'button', 'bt-temperature-pad-key', halfDayName)
    halfDayButton.addEventListener('click', function chooseHalfDay() {
      isAfternoon = halfDayName === 'PM'
      applyChange()
    })
    halfDayButtons.push(halfDayButton)
  }
  appendElement(lastRow, 'button', 'bt-temperature-pad-key', 'Now').addEventListener('click', () => eventCallbacks.onNowChosen())
  showTime()
}
