// New symptoms / Edit symptoms screen for a cycle (redesigned with the user,
// 2026-12-27):
//   - One date and time at the top, or with "Time range" on, two. It goes with
//     everything on the screen. Symptoms are tied to dates, never to a phase or
//     a cycle day, so neither is shown.
//   - Nothing is on the screen until it is added: a button for each symptom
//     shown in settings, and a menu (•••) with everything else. An added symptom
//     has no value yet; Save needs a value for each. ✕ removes it again.
//   - The user's own topics can be added too. They are saved to the topic, never
//     to the cycle. One with a start and an end asks which it is; in a time
//     range it is saved as both.
//   - Editing shows only the edited reading, with Delete.
// No native inputs: everything is buttons, per the secure-input rules.
//
// Signature: renderCycleSymptomEntryScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, startOnDate?, editedEntry?,
//                       addableTopics? (see listTopicsForQuickEntry),
//                       deviceSpecificSettings?: for the temperature unit }
//   eventCallbacks:   { onSaveRequested(readings[{item, value, timing, when, until?}],
//                         topicReadings?[{topicId, numericValues, temperatureUnit?, when, until?, durationState?}]),
//                       onDeleteRequested(), onCancelled() }

import CYCLE_ITEM_DEFINITIONS from '../../../policy/cycleItems.json' with { type: 'json' }
import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { describeTemperatureProblem } from '../../../temperature/describeTemperatureProblem.js'
import { readTemperatureUnit } from '../../../temperature/readTemperatureUnit.js'
import { formatClockTime } from '../../formatting/formatClockTime.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'
import { renderCalendarDayPicker } from '../../widgets/calendarDayPicker/renderCalendarDayPicker.js'
import { renderClockTimePad } from '../../widgets/clockTimePad/renderClockTimePad.js'
import { renderTemperaturePad } from '../../widgets/temperaturePad/renderTemperaturePad.js'
import { renderConfirmationOverlay } from '../../widgets/confirmationOverlay/renderConfirmationOverlay.js'

const NUMERIC_DETAIL_CHOICES = Array.from({ length: 11 }, (unusedValue, choiceIndex) => [String(choiceIndex), String(choiceIndex)])
const DURATION_STATE_CHOICES = [['start', 'Start'], ['update', 'Update'], ['end', 'End']]
const TOPIC_NAME_PREFIX = 'topic '
// Only keeps the month arrows from going back forever.
const EARLIEST_DATE_DAYS_AGO = 3650

// The same clock time on another local calendar date, as an ISO timestamp.
function moveToCalendarDate(clockTime, calendarDateString) {
  const [yearNumber, monthNumber, dayNumber] = calendarDateString.split('-').map(Number)
  return new Date(yearNumber, monthNumber - 1, dayNumber, clockTime.getHours(), clockTime.getMinutes()).toISOString()
}

export function renderCycleSymptomEntryScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const { cycle, startOnDate, editedEntry, addableTopics = [], deviceSpecificSettings } = applicationState
  const temperatureUnit = readTemperatureUnit(deviceSpecificSettings)
  rootElement.replaceChildren()
  rootElement.classList.add('bt-cycle-symptom-entry-shell')

  // Everything that can be added, by name: the cycle's items, then topics.
  const symptomsByName = new Map()
  for (const [itemName, { label, choices }] of Object.entries(CYCLE_ITEM_DEFINITIONS)) symptomsByName.set(itemName, { label, choices })
  for (const oneTopic of addableTopics) symptomsByName.set(TOPIC_NAME_PREFIX + oneTopic.topicId, { label: oneTopic.topicName, topic: oneTopic })
  const usualNames = ((cycle && cycle.entryScreenItems) || [])
    .filter((oneSetting) => oneSetting.shown)
    .map((oneSetting) => (oneSetting.item === 'topic' ? TOPIC_NAME_PREFIX + oneSetting.topicId : oneSetting.item))
    .filter((oneName) => symptomsByName.has(oneName))

  // What is on the screen, in the order it was added:
  //   { symptomName, value (of a cycle's item), numbers: { [detailId]: number },
  //     temperatureTexts: { [detailId]: what was typed }, isConfirmed (for a
  //     topic without numbers), durationState }
  let addedSymptoms = []
  const buildAddedSymptom = (symptomName) => ({ symptomName, numbers: {}, temperatureTexts: {} })
  if (editedEntry) addedSymptoms = [{ ...buildAddedSymptom(editedEntry.item), value: editedEntry.value }]

  // One time, or two for a range. null means now, read at the moment of saving.
  let chosenTimes = [null]
  if (editedEntry) chosenTimes = editedEntry.until ? [editedEntry.when, editedEntry.until] : [editedEntry.when]
  else if (startOnDate) chosenTimes = [moveToCalendarDate(new Date(), startOnDate)]
  // { timeIndex, partName: 'date' or 'time' } whose calendar or number pad is open.
  let openedPart = null
  let typedTimeIsWrong = false
  let moreMenuIsOpen = false

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  const screenContainer = appendElement(rootElement, 'div', 'bt-cycle-symptom-entry-container')
  const addBlock = appendElement(rootElement, 'div', 'bt-cycle-symptom-entry-add-block')
  const actionBar = appendElement(rootElement, 'div', 'bt-cycle-symptom-entry-action-bar bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-cycle-symptom-entry-cancel-button bt-themed-back-button', 'Cancel')
    .addEventListener('click', () => eventCallbacks.onCancelled())
  if (editedEntry) {
    actionBar.classList.add('bt-cycle-symptom-entry-action-bar--editing')
    appendElement(actionBar, 'button', 'bt-cycle-symptom-entry-delete-button', 'Delete').addEventListener('click', function askBeforeDeleting() {
      const removeOverlay = renderConfirmationOverlay(rootElement, {
        message: 'Delete this ' + CYCLE_ITEM_DEFINITIONS[editedEntry.item].label.toLowerCase() + ' entry?'
      }, {
        onConfirmed() { removeOverlay(); eventCallbacks.onDeleteRequested() },
        onCancelled() { removeOverlay() }
      })
    })
  }
  const saveButton = appendElement(actionBar, 'button', 'bt-cycle-symptom-entry-save-button', 'Save')

  const messageElement = ownerDocument.createElement('p')
  messageElement.className = 'bt-cycle-symptom-entry-message'
  messageElement.setAttribute('role', 'status')

  const isRange = () => chosenTimes.length === 2
  const readTime = (timeIndex) => chosenTimes[timeIndex] || new Date().toISOString()
  const readDate = (timeIndex) => convertIsoTimestampToLocalCalendarDateString(readTime(timeIndex))

  // --- The date and time

  function appendTimeRow(timeCard, timeIndex) {
    const timeRow = appendElement(timeCard, 'div', 'bt-cycle-symptom-entry-time-row')
    const describePart = { date: () => formatShortCalendarDate(readDate(timeIndex)), time: () => formatClockTime(readTime(timeIndex)) }
    const partButtons = {}
    for (const partName of ['date', 'time']) {
      const isOpen = Boolean(openedPart) && openedPart.timeIndex === timeIndex && openedPart.partName === partName
      const partButton = appendElement(timeRow, 'button', 'bt-cycle-symptom-entry-time-button', describePart[partName]() + ' ▾')
      partButton.setAttribute('data-time-part', partName)
      partButton.setAttribute('aria-expanded', String(isOpen))
      partButton.addEventListener('click', function togglePart() {
        openedPart = isOpen ? null : { timeIndex, partName }
        rerenderTimes()
      })
      partButtons[partName] = partButton
    }
    if (timeIndex === 0) appendRangeSwitch(timeRow)
    if (!openedPart || openedPart.timeIndex !== timeIndex) return
    if (openedPart.partName === 'date') {
      const todayDate = convertIsoTimestampToLocalCalendarDateString(new Date().toISOString())
      renderCalendarDayPicker(timeCard, {
        selectedDate: readDate(timeIndex), minimumDate: addCalendarDaysToDateString(todayDate, -EARLIEST_DATE_DAYS_AGO), maximumDate: todayDate
      }, {
        onDaySelected(calendarDate) { changeTime(timeIndex, moveToCalendarDate(new Date(readTime(timeIndex)), calendarDate)) }
      })
      return
    }
    const shownTime = new Date(readTime(timeIndex))
    renderClockTimePad(timeCard, { hourNumber: shownTime.getHours(), minuteNumber: shownTime.getMinutes() }, {
      // Only the button's text changes, so the number pad stays as it is.
      onTimeTyped(typedTime) {
        typedTimeIsWrong = typedTime === null
        messageElement.textContent = ''
        if (typedTimeIsWrong) return
        const changedTime = new Date(readTime(timeIndex))
        changedTime.setHours(typedTime.hourNumber, typedTime.minuteNumber, 0, 0)
        chosenTimes[timeIndex] = changedTime.toISOString()
        partButtons.time.textContent = describePart.time() + ' ▾'
      },
      onNowChosen() { changeTime(timeIndex, null) },
      onDone() {
        openedPart = null
        rerenderTimes()
      }
    })
  }

  function changeTime(timeIndex, changedTime) {
    chosenTimes[timeIndex] = changedTime
    openedPart = null
    rerenderTimes()
  }

  function appendRangeSwitch(timeRow) {
    const rangeSwitch = appendElement(timeRow, 'button', 'bt-cycle-symptom-entry-range-switch', 'Time range')
    rangeSwitch.setAttribute('role', 'switch')
    rangeSwitch.setAttribute('aria-checked', String(isRange()))
    rangeSwitch.addEventListener('click', function toggleRange() {
      chosenTimes = isRange() ? [chosenTimes[0]] : [chosenTimes[0], chosenTimes[0]]
      openedPart = null
      rerenderTimes()
      // A topic with a start and an end shows other choices in a range.
      rerenderSymptoms()
    })
  }

  // --- The symptoms

  const symptomHasItsValue = ({ symptomName, value, numbers, isConfirmed, durationState }) => {
    const { topic } = symptomsByName.get(symptomName) || {}
    if (!topic) return value !== undefined
    if (topic.hasDuration && !isRange() && !durationState) return false
    if (topic.numericDetails.length === 0) return Boolean(isConfirmed || topic.hasDuration)
    return topic.numericDetails.every(({ detailId }) => numbers[detailId] !== undefined)
  }

  function appendChoiceRow(symptomCard, choices, pickedValue, handleChoice) {
    const choiceRow = appendElement(symptomCard, 'div', 'bt-cycle-symptom-entry-choice-row')
    for (const [choiceValue, choiceLabel] of choices) {
      const choiceButton = appendElement(choiceRow, 'button', 'bt-cycle-symptom-entry-choice-button', choiceLabel)
      choiceButton.setAttribute('data-choice-value', choiceValue)
      choiceButton.setAttribute('aria-pressed', String(choiceValue === pickedValue))
      // Tapping the picked value clears it.
      choiceButton.addEventListener('click', function pickChoice() {
        handleChoice(choiceValue === pickedValue ? undefined : choiceValue)
        rerenderSymptoms()
      })
    }
  }

  function appendTopicChoices(symptomCard, addedSymptom, { topicName, numericDetails, hasDuration }) {
    if (hasDuration && !isRange()) {
      appendChoiceRow(symptomCard, DURATION_STATE_CHOICES, addedSymptom.durationState, (pickedState) => { addedSymptom.durationState = pickedState })
    }
    if (numericDetails.length === 0 && !hasDuration) {
      appendChoiceRow(symptomCard, [['yes', 'Yes']], addedSymptom.isConfirmed ? 'yes' : undefined, (pickedValue) => { addedSymptom.isConfirmed = Boolean(pickedValue) })
    }
    for (const { detailId, detailName, isTemperature } of numericDetails) {
      if (detailName !== topicName) appendElement(symptomCard, 'p', 'bt-cycle-symptom-entry-hint', detailName)
      if (isTemperature) {
        renderTemperaturePad(symptomCard, { enteredText: addedSymptom.temperatureTexts[detailId] || '', unit: temperatureUnit }, {
          onTextChanged(enteredText) {
            addedSymptom.temperatureTexts[detailId] = enteredText
            addedSymptom.numbers[detailId] = enteredText ? Number(enteredText) : undefined
            refreshSaveButton()
          }
        })
        continue
      }
      const pickedNumber = addedSymptom.numbers[detailId]
      appendChoiceRow(symptomCard, NUMERIC_DETAIL_CHOICES, pickedNumber === undefined ? undefined : String(pickedNumber), function pickNumber(pickedValue) {
        addedSymptom.numbers[detailId] = pickedValue === undefined ? undefined : Number(pickedValue)
      })
    }
    appendElement(symptomCard, 'p', 'bt-cycle-symptom-entry-hint', 'Saves to your ' + topicName + ' topic, not to the cycle.')
  }

  function appendSymptomCard(addedSymptom) {
    const { label, choices, topic } = symptomsByName.get(addedSymptom.symptomName)
    const symptomCard = appendElement(symptomsElement, 'div', 'bt-cycle-symptom-entry-card bt-cycle-symptom-entry-item-card')
    symptomCard.setAttribute('data-cycle-item', addedSymptom.symptomName)
    const headerRow = appendElement(symptomCard, 'div', 'bt-cycle-symptom-entry-item-header')
    appendElement(headerRow, 'span', 'bt-cycle-symptom-entry-item-label', label)
    if (!editedEntry) {
      const removeButton = appendElement(headerRow, 'button', 'bt-cycle-symptom-entry-remove-button', '✕')
      removeButton.setAttribute('aria-label', 'Remove ' + label)
      removeButton.addEventListener('click', function removeSymptom() {
        addedSymptoms = addedSymptoms.filter((oneSymptom) => oneSymptom !== addedSymptom)
        rerenderSymptoms()
      })
    }
    if (topic) appendTopicChoices(symptomCard, addedSymptom, topic)
    else appendChoiceRow(symptomCard, choices, addedSymptom.value, (pickedValue) => { addedSymptom.value = pickedValue })
  }

  // --- What can be added

  function rerenderAddBlock() {
    addBlock.replaceChildren()
    const isNotAdded = (symptomName) => !addedSymptoms.some((oneSymptom) => oneSymptom.symptomName === symptomName)
    const usualNamesToAdd = usualNames.filter(isNotAdded)
    const otherNamesToAdd = [...symptomsByName.keys()].filter((oneName) => !usualNames.includes(oneName) && isNotAdded(oneName))
    addBlock.hidden = Boolean(editedEntry) || usualNamesToAdd.length + otherNamesToAdd.length === 0
    if (addBlock.hidden) return

    function addSymptom(symptomName) {
      addedSymptoms.push(buildAddedSymptom(symptomName))
      moreMenuIsOpen = false
      rerenderSymptoms()
      const addedCard = symptomsElement.lastElementChild
      if (typeof addedCard.scrollIntoView === 'function') addedCard.scrollIntoView({ block: 'nearest' })
    }
    for (const oneName of usualNamesToAdd) {
      appendElement(addBlock, 'button', 'bt-cycle-symptom-entry-add-button', '+ ' + symptomsByName.get(oneName).label)
        .addEventListener('click', () => addSymptom(oneName))
    }
    if (otherNamesToAdd.length === 0) return

    function toggleMoreMenu() {
      moreMenuIsOpen = !moreMenuIsOpen
      rerenderAddBlock()
    }
    const moreButton = appendElement(addBlock, 'button', 'bt-cycle-symptom-entry-add-button', '•••')
    moreButton.setAttribute('aria-label', 'More to add')
    moreButton.setAttribute('aria-haspopup', 'menu')
    moreButton.setAttribute('aria-expanded', String(moreMenuIsOpen))
    moreButton.addEventListener('click', toggleMoreMenu)
    if (!moreMenuIsOpen) return
    appendElement(addBlock, 'div', 'bt-cycle-symptom-entry-more-backdrop').addEventListener('click', toggleMoreMenu)
    const moreMenu = appendElement(addBlock, 'div', 'bt-cycle-symptom-entry-more-menu')
    moreMenu.setAttribute('role', 'menu')
    for (const oneName of otherNamesToAdd) {
      const menuItem = appendElement(moreMenu, 'button', 'bt-cycle-symptom-entry-more-item', symptomsByName.get(oneName).label)
      menuItem.setAttribute('role', 'menuitem')
      menuItem.addEventListener('click', () => addSymptom(oneName))
    }
  }

  function refreshSaveButton() {
    messageElement.textContent = ''
    saveButton.disabled = addedSymptoms.length === 0 || !addedSymptoms.every(symptomHasItsValue)
  }

  function rerenderTimes() {
    typedTimeIsWrong = false
    messageElement.textContent = ''
    timeCard.replaceChildren()
    chosenTimes.forEach((unusedTime, timeIndex) => appendTimeRow(timeCard, timeIndex))
  }

  function rerenderSymptoms() {
    symptomsElement.replaceChildren()
    addedSymptoms.forEach(appendSymptomCard)
    rerenderAddBlock()
    refreshSaveButton()
  }

  // --- Saving

  function findProblem() {
    const currentTime = new Date()
    if (typedTimeIsWrong) return 'Check the time.'
    if (chosenTimes.some((oneTime) => oneTime && new Date(oneTime) > currentTime)) return 'This time has not come yet.'
    if (isRange() && new Date(readTime(1)) <= new Date(readTime(0))) return 'The second time must be later than the first.'
    return addedSymptoms.flatMap((oneSymptom) => Object.values(oneSymptom.temperatureTexts))
      .map((enteredText) => describeTemperatureProblem(enteredText, temperatureUnit)).find(Boolean)
  }

  function buildTopicReadings({ numbers, temperatureTexts, durationState }, { topicId, hasDuration }, startTime, endTime) {
    const topicReading = {
      topicId, numericValues: numbers, when: startTime, ...(Object.keys(temperatureTexts).length > 0 ? { temperatureUnit } : {})
    }
    if (!hasDuration) return [{ ...topicReading, ...(endTime ? { until: endTime } : {}) }]
    if (!endTime) return [{ ...topicReading, durationState }]
    return [{ ...topicReading, durationState: 'start' }, { ...topicReading, when: endTime, durationState: 'end' }]
  }

  saveButton.addEventListener('click', function saveUnlessThereIsProblem() {
    const problemText = findProblem()
    if (problemText) {
      messageElement.textContent = problemText
      if (typeof messageElement.scrollIntoView === 'function') messageElement.scrollIntoView({ block: 'nearest' })
      return
    }
    const startTime = readTime(0)
    const endTime = isRange() ? readTime(1) : null
    const cycleReadings = []
    const topicReadings = []
    for (const oneSymptom of addedSymptoms) {
      const { topic } = symptomsByName.get(oneSymptom.symptomName)
      if (topic) topicReadings.push(...buildTopicReadings(oneSymptom, topic, startTime, endTime))
      else {
        cycleReadings.push({
          item: oneSymptom.symptomName, value: oneSymptom.value, timing: endTime ? 'range' : 'specific', when: startTime, ...(endTime ? { until: endTime } : {})
        })
      }
    }
    eventCallbacks.onSaveRequested(cycleReadings, ...(topicReadings.length > 0 ? [topicReadings] : []))
  })

  appendElement(screenContainer, 'h2', 'bt-cycle-symptom-entry-heading', editedEntry ? 'Edit symptoms' : 'New symptoms')
  const timeCard = appendElement(screenContainer, 'div', 'bt-cycle-symptom-entry-card')
  screenContainer.appendChild(messageElement)
  const symptomsElement = appendElement(screenContainer, 'div', 'bt-cycle-symptom-entry-symptoms')
  rerenderTimes()
  rerenderSymptoms()

  return function cleanupCycleSymptomEntryScreen() {
    rootElement.classList.remove('bt-cycle-symptom-entry-shell')
    rootElement.replaceChildren()
  }
}
