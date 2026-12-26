// New symptoms / Edit symptoms screen for a cycle (decided 2026-12-03/04/24):
//   - When: now, or any past date and time, picked with our own buttons.
//     Shows the cycle day, never a phase: a symptom belongs to a cycle and
//     has a time; it is never attached to a phase (user, 2026-12-24).
//   - One separate card per shown item; NOTHING preselected. Choices are
//     separate buttons (no on/off toggles, which imply an answer); tapping a
//     selected choice clears it. Only picked items are saved.
//   - Each item has a "Duration" dropdown: Specific time (the default, at the
//     When time) or Time range (from the When date to a last day). There is no
//     "whole phase" symptom (user, 2026-12-24).
//   - Editing shows only the edited reading, with Delete.
//   - Temperature has its own number pad and unit, and no duration.
//   - The user's own topics can be reported here too. They are saved to the
//     topic, never to the cycle.
//   - "+ Add item" shows a hidden item or topic, for this time only.
// No native inputs: everything is buttons, per the secure-input rules.
//
// Signature: renderCycleSymptomEntryScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cyclePhases, startOnDate?, editedEntry?,
//                       addableTopics? (see listTopicsForQuickEntry) }
//   eventCallbacks:   { onSaveRequested(readings[{item, value, unit?, timing, when, until?}],
//                         topicReadings?[{topicId, numericValues, when}]),
//                       onDeleteRequested(), onCancelled() }

import CYCLE_ITEM_DEFINITIONS from '../../../policy/cycleItems.json' with { type: 'json' }
import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { countCalendarDaysBetweenDateStrings } from '../../../cycles/countCalendarDaysBetweenDateStrings.js'
import { formatCalendarDateRange } from '../../formatting/formatCalendarDateRange.js'
import { formatDateAndTime } from '../../formatting/formatDateAndTime.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'
import { renderCalendarDayPicker } from '../../widgets/calendarDayPicker/renderCalendarDayPicker.js'
import { renderConfirmationOverlay } from '../../widgets/confirmationOverlay/renderConfirmationOverlay.js'

const DURATION_OPTIONS = [['specific', 'Specific time'], ['range', 'Time range']]
const NUMERIC_DETAIL_CHOICES = Array.from({ length: 11 }, (unusedValue, choiceIndex) => [String(choiceIndex), String(choiceIndex)])
const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫']
const LONGEST_TEMPERATURE_TEXT = 6
const TIME_STEPS = [['−1 h', -60], ['−5 m', -5], ['+5 m', 5], ['+1 h', 60]]
// Only keeps the month arrows from going back forever.
const EARLIEST_DATE_DAYS_AGO = 3650
const MILLISECONDS_PER_MINUTE = 60000
const NOTHING_SELECTED_MESSAGE_TEXT = 'Nothing selected — tap a value for anything you want to report.'

// The same clock time on another local calendar date, as an ISO timestamp.
function moveToCalendarDate(clockTime, calendarDateString) {
  const [yearNumber, monthNumber, dayNumber] = calendarDateString.split('-').map(Number)
  return new Date(yearNumber, monthNumber - 1, dayNumber, clockTime.getHours(), clockTime.getMinutes()).toISOString()
}

export function renderCycleSymptomEntryScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  rootElement.classList.add('bt-cycle-symptom-entry-shell')

  const displayedCycle = (applicationState && applicationState.cycle) || { entryScreenItems: [] }
  const cyclePhases = (applicationState && applicationState.cyclePhases) || []
  const editedEntry = (applicationState && applicationState.editedEntry) || null
  const shownItemNames = editedEntry
    ? [editedEntry.item]
    : (displayedCycle.entryScreenItems || [])
      .filter((oneItemSetting) => oneItemSetting.shown && CYCLE_ITEM_DEFINITIONS[oneItemSetting.item])
      .map((oneItemSetting) => oneItemSetting.item)

  const pickedValueByItem = {}
  const timingByItem = {}
  const addableTopics = (applicationState && applicationState.addableTopics) || []
  const shownTopicIdentifiers = editedEntry ? [] : (displayedCycle.entryScreenItems || [])
    .filter((oneItemSetting) => oneItemSetting.item === 'topic' && oneItemSetting.shown)
    .map((oneItemSetting) => oneItemSetting.topicId)
    .filter((oneIdentifier) => addableTopics.some((oneTopic) => oneTopic.topicId === oneIdentifier))
  // topicId -> { [detailId]: number }; present once anything was tapped.
  const pickedNumbersByTopic = {}
  let temperatureUnit = (editedEntry && editedEntry.unit) || displayedCycle.temperatureUnit || 'C'
  let keypadIsOpen = false
  let addItemListIsOpen = false
  const rangeLastDateByItem = {}
  for (const oneItemName of shownItemNames) timingByItem[oneItemName] = 'specific'
  // null means "now", read at the moment of saving.
  let chosenWhen = null
  if (editedEntry) {
    pickedValueByItem[editedEntry.item] = editedEntry.value
    if (editedEntry.until) {
      timingByItem[editedEntry.item] = 'range'
      rangeLastDateByItem[editedEntry.item] = convertIsoTimestampToLocalCalendarDateString(editedEntry.until)
    }
    chosenWhen = editedEntry.when
  } else if (applicationState && applicationState.startOnDate) {
    // The user picked a past day in the overview.
    chosenWhen = moveToCalendarDate(new Date(), applicationState.startOnDate)
  }
  let whenPanelIsOpen = false
  let openDurationMenuItemName = null

  const screenContainer = ownerDocument.createElement('div')
  screenContainer.className = 'bt-cycle-symptom-entry-container'
  rootElement.appendChild(screenContainer)

  const actionBar = ownerDocument.createElement('div')
  actionBar.className = 'bt-cycle-symptom-entry-action-bar bt-fixed-bottom-action-bar'
  rootElement.appendChild(actionBar)

  const cancelButton = ownerDocument.createElement('button')
  cancelButton.type = 'button'
  cancelButton.className = 'bt-cycle-symptom-entry-cancel-button bt-themed-back-button'
  cancelButton.textContent = 'Cancel'
  actionBar.appendChild(cancelButton)

  const saveButton = ownerDocument.createElement('button')
  saveButton.type = 'button'
  saveButton.className = 'bt-cycle-symptom-entry-save-button'
  saveButton.textContent = 'Save'
  if (editedEntry) {
    actionBar.classList.add('bt-cycle-symptom-entry-action-bar--editing')
    const deleteButton = ownerDocument.createElement('button')
    deleteButton.type = 'button'
    deleteButton.className = 'bt-cycle-symptom-entry-delete-button'
    deleteButton.textContent = 'Delete'
    deleteButton.addEventListener('click', function askBeforeDeleting() {
      const removeOverlay = renderConfirmationOverlay(
        rootElement,
        { message: 'Delete this ' + CYCLE_ITEM_DEFINITIONS[editedEntry.item].label.toLowerCase() + ' entry?' },
        {
          onConfirmed() { removeOverlay(); eventCallbacks.onDeleteRequested() },
          onCancelled() { removeOverlay() }
        }
      )
    })
    actionBar.appendChild(deleteButton)
  }
  actionBar.appendChild(saveButton)

  const readWhenIsoTimestamp = () => chosenWhen || new Date().toISOString()
  const readWhenDate = () => convertIsoTimestampToLocalCalendarDateString(readWhenIsoTimestamp())
  const readTodayDate = () => convertIsoTimestampToLocalCalendarDateString(new Date().toISOString())

  function changeWhen(newWhenIsoTimestamp) {
    const currentTime = new Date()
    chosenWhen = newWhenIsoTimestamp !== null && new Date(newWhenIsoTimestamp) > currentTime
      ? currentTime.toISOString()
      : newWhenIsoTimestamp
    for (const oneItemName of shownItemNames) {
      if (rangeLastDateByItem[oneItemName] < readWhenDate()) delete rangeLastDateByItem[oneItemName]
    }
    rerenderScreen()
  }

  function describeCycleDayOnWhenDate() {
    const whenDate = readWhenDate()
    const matchingPhase = cyclePhases.find(
      (onePhase) => onePhase.startDate <= whenDate && (onePhase.endDate === null || whenDate <= onePhase.endDate)
    )
    if (!matchingPhase || !matchingPhase.cycleStartDate) return null
    return 'Cycle day ' + (countCalendarDaysBetweenDateStrings(matchingPhase.cycleStartDate, whenDate) + 1)
  }

  function appendWhenPanel(parentElement) {
    const todayDate = readTodayDate()
    renderCalendarDayPicker(parentElement, {
      selectedDate: chosenWhen ? readWhenDate() : null,
      minimumDate: addCalendarDaysToDateString(todayDate, -EARLIEST_DATE_DAYS_AGO),
      maximumDate: todayDate
    }, {
      onDaySelected(calendarDate) { changeWhen(moveToCalendarDate(new Date(readWhenIsoTimestamp()), calendarDate)) }
    })
    const timeRow = ownerDocument.createElement('div')
    timeRow.className = 'bt-cycle-symptom-entry-time-row'
    parentElement.appendChild(timeRow)
    for (const [stepLabel, stepMinutes] of TIME_STEPS) {
      appendSmallButton(timeRow, stepLabel, function changeTime() {
        const steppedWhen = new Date(new Date(readWhenIsoTimestamp()).getTime() + stepMinutes * MILLISECONDS_PER_MINUTE).toISOString()
        // Time buttons never change the day.
        if (convertIsoTimestampToLocalCalendarDateString(steppedWhen) === readWhenDate()) changeWhen(steppedWhen)
      })
    }
    appendSmallButton(timeRow, 'Now', function resetToNow() { changeWhen(null) })
  }

  function appendSmallButton(parentElement, buttonText, handleClick) {
    const smallButton = ownerDocument.createElement('button')
    smallButton.type = 'button'
    smallButton.className = 'bt-cycle-symptom-entry-small-button'
    smallButton.textContent = buttonText
    smallButton.addEventListener('click', handleClick)
    parentElement.appendChild(smallButton)
  }

  function appendRangeControls(itemCard, itemName) {
    const rangeLastDate = rangeLastDateByItem[itemName]
    if (rangeLastDate) {
      appendSmallButton(itemCard, formatCalendarDateRange(readWhenDate(), rangeLastDate) + ' ▾', function chooseAnotherLastDay() {
        delete rangeLastDateByItem[itemName]
        rerenderScreen()
      })
      return
    }
    const rangeHint = ownerDocument.createElement('p')
    rangeHint.className = 'bt-cycle-symptom-entry-hint'
    rangeHint.textContent = 'From ' + formatShortCalendarDate(readWhenDate()) + '. Tap the last day:'
    itemCard.appendChild(rangeHint)
    renderCalendarDayPicker(itemCard, {
      selectedDate: null, firstShownDate: readWhenDate(), minimumDate: readWhenDate(), maximumDate: readTodayDate()
    }, {
      onDaySelected(calendarDate) {
        rangeLastDateByItem[itemName] = calendarDate
        messageElement.textContent = ''
        rerenderScreen()
      }
    })
  }

  function buildHeaderAndContext() {
    const headingElement = ownerDocument.createElement('h2')
    headingElement.className = 'bt-cycle-symptom-entry-heading'
    headingElement.textContent = editedEntry ? 'Edit symptoms' : 'New symptoms'
    screenContainer.appendChild(headingElement)

    const contextCard = ownerDocument.createElement('div')
    contextCard.className = 'bt-cycle-symptom-entry-card'
    const whenButton = ownerDocument.createElement('button')
    whenButton.type = 'button'
    whenButton.className = 'bt-cycle-symptom-entry-when-button'
    whenButton.textContent = 'When · ' + (chosenWhen ? formatDateAndTime(chosenWhen) : 'Now') + ' ▾'
    whenButton.setAttribute('aria-expanded', String(whenPanelIsOpen))
    whenButton.addEventListener('click', function toggleWhenPanel() {
      whenPanelIsOpen = !whenPanelIsOpen
      rerenderScreen()
    })
    contextCard.appendChild(whenButton)
    if (whenPanelIsOpen) appendWhenPanel(contextCard)
    const cycleDayText = describeCycleDayOnWhenDate()
    if (cycleDayText) {
      const cycleDayLine = ownerDocument.createElement('div')
      cycleDayLine.className = 'bt-cycle-symptom-entry-cycle-day'
      cycleDayLine.textContent = cycleDayText
      contextCard.appendChild(cycleDayLine)
    }
    screenContainer.appendChild(contextCard)

    if (editedEntry) return
    const hintParagraph = ownerDocument.createElement('p')
    hintParagraph.className = 'bt-cycle-symptom-entry-hint'
    hintParagraph.textContent = 'Tap only what you want to report. Nothing is selected until you choose it.'
    screenContainer.appendChild(hintParagraph)
  }

  function appendChoiceRow(itemCard, choices, isPicked, handleChoice) {
    const choiceRow = ownerDocument.createElement('div')
    choiceRow.className = 'bt-cycle-symptom-entry-choice-row'
    for (const [choiceValue, choiceLabel] of choices) {
      const choiceButton = ownerDocument.createElement('button')
      choiceButton.type = 'button'
      choiceButton.className = 'bt-cycle-symptom-entry-choice-button'
      choiceButton.setAttribute('data-choice-value', choiceValue)
      choiceButton.setAttribute('aria-pressed', String(isPicked(choiceValue)))
      choiceButton.textContent = choiceLabel
      choiceButton.addEventListener('click', function toggleChoice() {
        handleChoice(choiceValue)
        messageElement.textContent = ''
        rerenderScreen()
      })
      choiceRow.appendChild(choiceButton)
    }
    itemCard.appendChild(choiceRow)
  }

  function appendTemperatureEntry(itemCard) {
    const enteredText = pickedValueByItem.temperature
    const entryRow = ownerDocument.createElement('div')
    entryRow.className = 'bt-cycle-symptom-entry-time-row bt-cycle-symptom-entry-temperature-row'
    itemCard.appendChild(entryRow)
    appendSmallButton(entryRow, enteredText ? enteredText + ' °' + temperatureUnit : 'Enter °' + temperatureUnit, function toggleKeypad() {
      keypadIsOpen = !keypadIsOpen
      rerenderScreen()
    })
    const otherUnit = temperatureUnit === 'C' ? 'F' : 'C'
    appendSmallButton(entryRow, '°' + otherUnit, function changeUnit() {
      temperatureUnit = otherUnit
      rerenderScreen()
    })
    if (!keypadIsOpen) return
    const keypadElement = ownerDocument.createElement('div')
    keypadElement.className = 'bt-cycle-symptom-entry-keypad'
    itemCard.appendChild(keypadElement)
    for (const oneKey of KEYPAD_KEYS) {
      appendSmallButton(keypadElement, oneKey, function pressKey() {
        const currentText = pickedValueByItem.temperature || ''
        let changedText = currentText
        if (oneKey === '⌫') changedText = currentText.slice(0, -1)
        else if (!(oneKey === '.' && currentText.includes('.')) && currentText.length < LONGEST_TEMPERATURE_TEXT) changedText += oneKey
        pickedValueByItem.temperature = changedText || undefined
        messageElement.textContent = ''
        rerenderScreen()
      })
      keypadElement.lastChild.setAttribute('data-keypad-key', oneKey)
    }
  }

  function buildTopicCard(topicIdentifier) {
    const { topicName, numericDetails } = addableTopics.find((oneTopic) => oneTopic.topicId === topicIdentifier)
    const topicCard = ownerDocument.createElement('div')
    topicCard.className = 'bt-cycle-symptom-entry-card bt-cycle-symptom-entry-item-card'
    topicCard.setAttribute('data-cycle-item', 'topic ' + topicIdentifier)
    function appendText(className, textContent) {
      const textElement = ownerDocument.createElement('p')
      textElement.className = className
      textElement.textContent = textContent
      topicCard.appendChild(textElement)
    }
    appendText('bt-cycle-symptom-entry-item-label', topicName)
    const pickedNumbers = pickedNumbersByTopic[topicIdentifier]
    if (numericDetails.length === 0) {
      appendChoiceRow(topicCard, [['yes', 'Yes']], () => pickedNumbers !== undefined, function toggleTopic() {
        if (pickedNumbers) delete pickedNumbersByTopic[topicIdentifier]
        else pickedNumbersByTopic[topicIdentifier] = {}
      })
    }
    for (const { detailId, detailName } of numericDetails) {
      appendText('bt-cycle-symptom-entry-hint', detailName)
      appendChoiceRow(topicCard, NUMERIC_DETAIL_CHOICES, (choiceValue) => Boolean(pickedNumbers) && pickedNumbers[detailId] === Number(choiceValue), function pickNumber(choiceValue) {
        const { [detailId]: formerNumber, ...otherNumbers } = pickedNumbers || {}
        const changedNumbers = formerNumber === Number(choiceValue) ? otherNumbers : { ...otherNumbers, [detailId]: Number(choiceValue) }
        if (Object.keys(changedNumbers).length > 0) pickedNumbersByTopic[topicIdentifier] = changedNumbers
        else delete pickedNumbersByTopic[topicIdentifier]
      })
    }
    appendText('bt-cycle-symptom-entry-hint', 'Saves to your ' + topicName + ' topic, not to the cycle.')
    return topicCard
  }

  function appendAddItemList() {
    const hiddenItems = Object.entries(CYCLE_ITEM_DEFINITIONS)
      .filter(([itemName]) => !shownItemNames.includes(itemName))
      .map(([itemName, itemDefinition]) => [itemDefinition.label, function showItem() {
        timingByItem[itemName] = 'specific'
        shownItemNames.push(itemName)
      }])
    const hiddenTopics = addableTopics
      .filter((oneTopic) => !shownTopicIdentifiers.includes(oneTopic.topicId))
      .map((oneTopic) => [oneTopic.topicName, () => shownTopicIdentifiers.push(oneTopic.topicId)])
    const addableItems = hiddenItems.concat(hiddenTopics)
    if (addableItems.length === 0) return
    appendSmallButton(screenContainer, '+ Add item', function toggleAddItemList() {
      addItemListIsOpen = !addItemListIsOpen
      rerenderScreen()
    })
    if (!addItemListIsOpen) return
    const listElement = ownerDocument.createElement('div')
    listElement.className = 'bt-cycle-symptom-entry-card bt-cycle-symptom-entry-add-list'
    screenContainer.appendChild(listElement)
    for (const [itemLabel, showItem] of addableItems) {
      appendSmallButton(listElement, itemLabel, function addItem() {
        showItem()
        addItemListIsOpen = false
        rerenderScreen()
      })
      listElement.lastChild.setAttribute('data-addable-item', itemLabel)
    }
  }

  function buildItemCard(itemName) {
    const itemDefinition = CYCLE_ITEM_DEFINITIONS[itemName]
    const itemCard = ownerDocument.createElement('div')
    itemCard.className = 'bt-cycle-symptom-entry-card bt-cycle-symptom-entry-item-card'
    itemCard.setAttribute('data-cycle-item', itemName)

    const itemHeaderRow = ownerDocument.createElement('div')
    itemHeaderRow.className = 'bt-cycle-symptom-entry-item-header'
    const itemLabel = ownerDocument.createElement('span')
    itemLabel.className = 'bt-cycle-symptom-entry-item-label'
    itemLabel.textContent = itemDefinition.label
    itemHeaderRow.appendChild(itemLabel)

    if (itemDefinition.isTemperature) {
      itemCard.appendChild(itemHeaderRow)
      appendTemperatureEntry(itemCard)
      return itemCard
    }

    const durationLabel = ownerDocument.createElement('span')
    durationLabel.className = 'bt-cycle-symptom-entry-duration-label'
    durationLabel.textContent = 'Duration'
    itemHeaderRow.appendChild(durationLabel)

    const durationWrap = ownerDocument.createElement('span')
    durationWrap.className = 'bt-cycle-symptom-entry-duration-wrap'
    const durationButton = ownerDocument.createElement('button')
    durationButton.type = 'button'
    durationButton.className = 'bt-cycle-symptom-entry-duration-button'
    const currentTimingLabel = DURATION_OPTIONS.find((oneOption) => oneOption[0] === timingByItem[itemName])[1]
    durationButton.textContent = currentTimingLabel + ' ▾'
    durationButton.setAttribute('aria-haspopup', 'listbox')
    durationButton.setAttribute('aria-expanded', String(openDurationMenuItemName === itemName))
    durationButton.addEventListener('click', function toggleDurationMenu() {
      openDurationMenuItemName = openDurationMenuItemName === itemName ? null : itemName
      rerenderScreen()
    })
    durationWrap.appendChild(durationButton)
    if (openDurationMenuItemName === itemName) {
      const durationMenu = ownerDocument.createElement('div')
      durationMenu.className = 'bt-cycle-symptom-entry-duration-menu'
      durationMenu.setAttribute('role', 'listbox')
      for (const [optionValue, optionLabel] of DURATION_OPTIONS) {
        const optionButton = ownerDocument.createElement('button')
        optionButton.type = 'button'
        optionButton.setAttribute('role', 'option')
        optionButton.setAttribute('data-duration-option', optionValue)
        optionButton.setAttribute('aria-selected', String(timingByItem[itemName] === optionValue))
        optionButton.textContent = (timingByItem[itemName] === optionValue ? '✓ ' : '') + optionLabel
        optionButton.addEventListener('click', function chooseDurationOption() {
          timingByItem[itemName] = optionValue
          openDurationMenuItemName = null
          rerenderScreen()
        })
        durationMenu.appendChild(optionButton)
      }
      durationWrap.appendChild(durationMenu)
    }
    itemHeaderRow.appendChild(durationWrap)
    itemCard.appendChild(itemHeaderRow)

    appendChoiceRow(itemCard, itemDefinition.choices, (choiceValue) => pickedValueByItem[itemName] === choiceValue, function pickValue(choiceValue) {
      pickedValueByItem[itemName] = pickedValueByItem[itemName] === choiceValue ? undefined : choiceValue
    })
    if (timingByItem[itemName] === 'range') appendRangeControls(itemCard, itemName)
    return itemCard
  }

  const messageElement = ownerDocument.createElement('p')
  messageElement.className = 'bt-cycle-symptom-entry-message'
  messageElement.setAttribute('role', 'status')

  function rerenderScreen() {
    screenContainer.replaceChildren()
    buildHeaderAndContext()
    for (const oneItemName of shownItemNames) screenContainer.appendChild(buildItemCard(oneItemName))
    for (const oneIdentifier of shownTopicIdentifiers) screenContainer.appendChild(buildTopicCard(oneIdentifier))
    if (!editedEntry) appendAddItemList()
    screenContainer.appendChild(messageElement)
  }

  function handleSaveButtonClick() {
    const pickedItemNames = shownItemNames.filter((oneItemName) => pickedValueByItem[oneItemName] !== undefined)
    const pickedTopicIdentifiers = shownTopicIdentifiers.filter((oneIdentifier) => pickedNumbersByTopic[oneIdentifier])
    if (pickedItemNames.length === 0 && pickedTopicIdentifiers.length === 0) {
      messageElement.textContent = NOTHING_SELECTED_MESSAGE_TEXT
      return
    }
    const itemNameWithoutLastDay = pickedItemNames.find(
      (oneItemName) => timingByItem[oneItemName] === 'range' && !rangeLastDateByItem[oneItemName]
    )
    if (itemNameWithoutLastDay) {
      messageElement.textContent = 'Tap the last day of the time range for '
        + CYCLE_ITEM_DEFINITIONS[itemNameWithoutLastDay].label + '.'
      return
    }
    const enteredTemperature = pickedItemNames.includes('temperature') ? Number(pickedValueByItem.temperature) : null
    const [lowestTemperature, highestTemperature] = CYCLE_ITEM_DEFINITIONS.temperature.acceptedRangeByUnit[temperatureUnit]
    if (enteredTemperature !== null && !(enteredTemperature >= lowestTemperature && enteredTemperature <= highestTemperature)) {
      messageElement.textContent = 'Check the temperature: it should be between ' + lowestTemperature + ' and ' + highestTemperature + ' °' + temperatureUnit + '.'
      return
    }
    const whenIsoTimestamp = readWhenIsoTimestamp()
    const topicReadings = pickedTopicIdentifiers.map((oneIdentifier) => ({
      topicId: oneIdentifier, numericValues: pickedNumbersByTopic[oneIdentifier], when: whenIsoTimestamp
    }))
    const pickedReadings = pickedItemNames.map((oneItemName) => ({
      item: oneItemName,
      value: pickedValueByItem[oneItemName],
      ...(oneItemName === 'temperature' ? { unit: temperatureUnit } : {}),
      timing: timingByItem[oneItemName],
      when: whenIsoTimestamp,
      ...(timingByItem[oneItemName] === 'range'
        ? { until: moveToCalendarDate(new Date(whenIsoTimestamp), rangeLastDateByItem[oneItemName]) }
        : {})
    }))
    if (eventCallbacks && typeof eventCallbacks.onSaveRequested === 'function') {
      eventCallbacks.onSaveRequested(pickedReadings, ...(topicReadings.length > 0 ? [topicReadings] : []))
    }
  }
  function handleCancelButtonClick() {
    if (eventCallbacks && typeof eventCallbacks.onCancelled === 'function') eventCallbacks.onCancelled()
  }
  saveButton.addEventListener('click', handleSaveButtonClick)
  cancelButton.addEventListener('click', handleCancelButtonClick)

  rerenderScreen()

  return function cleanupCycleSymptomEntryScreen() {
    saveButton.removeEventListener('click', handleSaveButtonClick)
    cancelButton.removeEventListener('click', handleCancelButtonClick)
    rootElement.classList.remove('bt-cycle-symptom-entry-shell')
    rootElement.replaceChildren()
  }
}
