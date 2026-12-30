// One symptom (detail) on the form of a topic entry: its name, when it was, its
// number and text, and ✕ to take it off.
//
// Signature: renderTopicEntrySymptom(parentElement, symptomOptions, eventCallbacks)
//   symptomOptions: { detail (as stored, see readTopicEntryTimes; from the topic's
//                     values for a new one), enabledFields (undefined: only the
//                     stored value is kept), temperatureUnit,
//                     suggestTime(): the time a new "Specify time" starts at,
//                     popOverParentElement: the screen }
//   eventCallbacks: { onRemoveRequested(), onChanged() }
// Returns { symptomElement, textField|null, setTimes(detail): shows other times,
//           and no choice of them without detail.timing,
//           settleTimes(): takes over an open panel; what is wrong with the times, or null,
//           readDetail(): as stored, or null if nothing was entered,
//           describeProblem(), removeSymptom() }.

import { clearActiveSecureFieldRegistration, getActiveSecureFieldRegistration } from '../../../secureInput/secureInputActiveFieldRegistry.js'
import { renderSecureVisibleTextField } from '../../../secureInput/renderSecureVisibleTextField.js'
import { convertTemperature } from '../../../temperature/convertTemperature.js'
import { describeTemperatureProblem } from '../../../temperature/describeTemperatureProblem.js'
import { readCurrentMinute } from '../dateAndTimeEntry/readCurrentMinute.js'
import { renderDateAndTimeEntry } from '../dateAndTimeEntry/renderDateAndTimeEntry.js'
import { renderNumericDial } from '../numericDial/renderNumericDial.js'
import { renderTemperaturePad } from '../temperaturePad/renderTemperaturePad.js'

const TIMING_NAMES = { whole: 'Whole time', time: 'Specify time', range: 'Time range' }

export function renderTopicEntrySymptom(parentElement, { detail, enabledFields, temperatureUnit, suggestTime, popOverParentElement }, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const { detailId, detailName } = detail
  const hasText = Boolean(enabledFields?.text?.enabled)
  const isTemperature = Boolean(detail.unit || (enabledFields?.numeric?.enabled && enabledFields.numeric.isTemperature))
  const hasDial = Boolean(enabledFields?.numeric?.enabled) && !isTemperature
  let { numericValue, unit } = detail
  let temperatureText = typeof numericValue === 'number' && unit ? String(convertTemperature(numericValue, unit, temperatureUnit)) : ''
  let temperatureWasTyped = !temperatureText
  // Only what goes with it: { timing, from?, until? }, or {} without a range.
  let shownTiming = {}
  let choicesAreOpen = false
  let timeEntry = null

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const symptomElement = appendElement(parentElement, 'div', 'bt-topic-entry-form-symptom')
  const headerElement = appendElement(symptomElement, 'div', 'bt-topic-entry-form-symptom-header')
  appendElement(headerElement, 'span', 'bt-topic-entry-form-symptom-name', detailName)
  const timingButton = appendElement(headerElement, 'button', 'bt-topic-entry-form-timing-button')
  const removeButton = appendElement(headerElement, 'button', 'bt-topic-entry-form-remove-button', '✕')
  removeButton.setAttribute('aria-label', 'Remove ' + detailName)
  removeButton.addEventListener('click', () => eventCallbacks.onRemoveRequested())
  const timingElement = appendElement(symptomElement, 'div', 'bt-topic-entry-form-timing')

  function chooseTiming(chosenTiming) {
    choicesAreOpen = false
    const { timing: formerTiming, from = suggestTime(), until = null } = shownTiming
    if (chosenTiming === 'whole') shownTiming = { timing: 'whole' }
    else if (chosenTiming === 'time') shownTiming = { timing: 'time', from }
    else shownTiming = { timing: 'range', from, until: formerTiming === 'range' ? until : null }
    rerenderTiming()
    eventCallbacks.onChanged()
  }

  function rerenderTiming() {
    timingElement.replaceChildren()
    timeEntry = null
    timingButton.hidden = !shownTiming.timing
    if (!shownTiming.timing) return
    timingButton.textContent = TIMING_NAMES[shownTiming.timing] + ' ▾'
    timingButton.setAttribute('aria-expanded', String(choicesAreOpen))
    if (choicesAreOpen) {
      const choicesElement = appendElement(timingElement, 'div', 'bt-topic-entry-form-timing-choices')
      for (const [timingName, timingText] of Object.entries(TIMING_NAMES)) {
        const choiceButton = appendElement(choicesElement, 'button', 'bt-topic-entry-form-timing-choice', timingText)
        choiceButton.setAttribute('aria-pressed', String(timingName === shownTiming.timing))
        choiceButton.addEventListener('click', () => chooseTiming(timingName))
      }
    }
    if (shownTiming.timing === 'whole') return
    timeEntry = renderDateAndTimeEntry(timingElement, {
      times: { startedAt: shownTiming.from, endedAt: shownTiming.timing === 'range' ? shownTiming.until : undefined },
      canHaveRange: false, endCanBeEmpty: true, rangeNotes: null, accessibleName: detailName, popOverParentElement
    }, {
      onTimesChanged({ startedAt, endedAt }) {
        // null: "Now".
        shownTiming.from = startedAt || readCurrentMinute()
        if (shownTiming.timing === 'range') shownTiming.until = endedAt
        eventCallbacks.onChanged()
      }
    })
  }
  const settleTimes = () => (timeEntry ? timeEntry.settleTimes() : null)
  timingButton.addEventListener('click', function toggleChoices() {
    settleTimes()
    choicesAreOpen = !choicesAreOpen
    rerenderTiming()
  })

  function setTimes({ timing, from, until }) {
    if (!timing) shownTiming = {}
    else if (timing === 'whole') shownTiming = { timing }
    else shownTiming = timing === 'time' ? { timing, from } : { timing, from, until }
    choicesAreOpen = false
    rerenderTiming()
  }

  if (isTemperature) {
    renderTemperaturePad(symptomElement, { enteredText: temperatureText, unit: temperatureUnit }, {
      onTextChanged(enteredText) {
        temperatureText = enteredText
        temperatureWasTyped = true
        eventCallbacks.onChanged()
      }
    })
  }
  if (hasDial) {
    renderNumericDial(appendElement(symptomElement, 'div', 'bt-topic-entry-form-dial-host'), { selectedNumericValue: numericValue }, {
      onValueSelected(chosenNumericValue) { numericValue = chosenNumericValue }
    })
  }
  let textField = null
  if (hasText) {
    textField = renderSecureVisibleTextField(appendElement(symptomElement, 'div', 'bt-topic-entry-form-text-host'), { placeholder: 'Text', allowsLineBreaks: true })
    for (const oneCharacter of detail.textValue || '') textField.fieldRegistration.appendCharacter(oneCharacter)
  }
  setTimes(detail)

  return {
    symptomElement,
    textField,
    setTimes,
    settleTimes,
    describeProblem: () => (isTemperature && temperatureWasTyped ? describeTemperatureProblem(temperatureText, temperatureUnit) : null),
    readDetail() {
      const textValue = textField ? textField.readBufferedContent() : detail.textValue
      // Left alone, a temperature stays as it was entered.
      const numberFields = isTemperature && temperatureWasTyped ? { numericValue: Number(temperatureText), unit: temperatureUnit } : { numericValue, unit }
      const readFields = {
        detailId,
        detailName,
        ...(numberFields.numericValue === undefined ? {} : { numericValue: numberFields.numericValue }),
        ...(numberFields.unit ? { unit: numberFields.unit } : {}),
        ...(textValue ? { textValue } : {}),
        ...shownTiming
      }
      return 'numericValue' in readFields || 'textValue' in readFields ? readFields : null
    },
    removeSymptom() {
      if (textField) {
        if (getActiveSecureFieldRegistration() === textField.fieldRegistration) clearActiveSecureFieldRegistration()
        textField.destroy()
      }
      symptomElement.remove()
    }
  }
}
