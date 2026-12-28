// New symptoms / Edit symptoms screen for a cycle (redesigned with the user,
// 2026-12-27):
//   - One date and time at the top, or with "Time range" on, two. It goes with
//     everything on the screen. Symptoms are tied to dates, never to a phase or
//     a cycle day, so neither is shown.
//   - Nothing is on the screen until it is added: a button for each symptom
//     shown in settings, and a menu (•••) with everything else. An added symptom
//     has no value yet; Save needs a value for each. ✕ removes it again.
//   - Only what belongs to the cycle. Everything else is a topic, logged from its
//     own bubble on home (user, 2026-12-27).
//   - Flow can be marked "Not part of a period"; off unless the user turns it on.
//   - Editing shows only the edited reading, with Delete.
// No native inputs: everything is buttons, per the secure-input rules.
//
// Signature: renderCycleSymptomEntryScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, startOnDate?, editedEntry? }
//   eventCallbacks:   { onSaveRequested(readings[{item, value, timing, when, until?,
//                         isNotPartOfPeriod?}]),
//                       onDeleteRequested(), onCancelled(),
//                       onNotHavingPeriodsRequested(): a screen of its own }

import CYCLE_ITEM_DEFINITIONS from '../../../policy/cycleItems.json' with { type: 'json' }
import notHavingPeriods from '../../../policy/notHavingPeriods.json' with { type: 'json' }
import { prependSmallMoon } from '../../widgets/cycleWordmark/prependSmallMoon.js'
import { renderConfirmationOverlay } from '../../widgets/confirmationOverlay/renderConfirmationOverlay.js'
import { renderDateAndTimeEntry } from '../../widgets/dateAndTimeEntry/renderDateAndTimeEntry.js'

const NOT_PART_OF_PERIOD_TEXT = 'Not part of a period'

// The same clock time on another local calendar date, as an ISO timestamp.
function moveToCalendarDate(clockTime, calendarDateString) {
  const [yearNumber, monthNumber, dayNumber] = calendarDateString.split('-').map(Number)
  return new Date(yearNumber, monthNumber - 1, dayNumber, clockTime.getHours(), clockTime.getMinutes()).toISOString()
}

export function renderCycleSymptomEntryScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const { cycle, startOnDate, editedEntry } = applicationState
  rootElement.replaceChildren()
  rootElement.classList.add('bt-cycle-symptom-entry-shell')

  const usualNames = ((cycle && cycle.entryScreenItems) || [])
    .filter((oneSetting) => oneSetting.shown)
    .map((oneSetting) => oneSetting.item)
    .filter((oneName) => CYCLE_ITEM_DEFINITIONS[oneName])

  // What is on the screen, in the order it was added:
  // { symptomName, value, isNotPartOfPeriod? }.
  let addedSymptoms = []
  if (editedEntry) addedSymptoms = [{ symptomName: editedEntry.item, value: editedEntry.value, isNotPartOfPeriod: editedEntry.isNotPartOfPeriod }]

  // One time, or two for a range (see renderDateAndTimeEntry).
  let chosenTimes = { startedAt: null, endedAt: undefined }
  if (editedEntry) chosenTimes = { startedAt: editedEntry.when, endedAt: editedEntry.until }
  else if (startOnDate) chosenTimes.startedAt = moveToCalendarDate(new Date(), startOnDate)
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

  const readStartTime = () => chosenTimes.startedAt || new Date().toISOString()

  // --- The symptoms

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

  // There from the start, so nothing moves when a value is picked.
  function appendNotPartOfPeriodSwitch(symptomCard, addedSymptom) {
    const switchRow = appendElement(symptomCard, 'div', 'bt-cycle-settings-row')
    appendElement(switchRow, 'span', '', NOT_PART_OF_PERIOD_TEXT)
    const markSwitch = appendElement(switchRow, 'button', 'bt-cycle-settings-switch')
    markSwitch.setAttribute('role', 'switch')
    markSwitch.setAttribute('aria-label', NOT_PART_OF_PERIOD_TEXT)
    markSwitch.setAttribute('aria-checked', String(Boolean(addedSymptom.isNotPartOfPeriod)))
    markSwitch.disabled = addedSymptom.value === CYCLE_ITEM_DEFINITIONS.flow.absentValue
    markSwitch.addEventListener('click', function toggleMark() {
      addedSymptom.isNotPartOfPeriod = !addedSymptom.isNotPartOfPeriod
      markSwitch.setAttribute('aria-checked', String(addedSymptom.isNotPartOfPeriod))
    })
  }

  function appendSymptomCard(addedSymptom) {
    const { label, choices } = CYCLE_ITEM_DEFINITIONS[addedSymptom.symptomName]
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
    appendChoiceRow(symptomCard, choices, addedSymptom.value, (pickedValue) => { addedSymptom.value = pickedValue })
    if (addedSymptom.symptomName === 'flow') appendNotPartOfPeriodSwitch(symptomCard, addedSymptom)
  }

  // --- What can be added

  function rerenderAddBlock() {
    addBlock.replaceChildren()
    const isNotAdded = (symptomName) => !addedSymptoms.some((oneSymptom) => oneSymptom.symptomName === symptomName)
    const usualNamesToAdd = usualNames.filter(isNotAdded)
    const otherNamesToAdd = Object.keys(CYCLE_ITEM_DEFINITIONS).filter((oneName) => !usualNames.includes(oneName) && isNotAdded(oneName))
    addBlock.hidden = Boolean(editedEntry) || usualNamesToAdd.length + otherNamesToAdd.length === 0
    if (addBlock.hidden) return

    function addSymptom(symptomName) {
      addedSymptoms.push({ symptomName })
      moreMenuIsOpen = false
      rerenderSymptoms()
      const addedCard = symptomsElement.lastElementChild
      if (typeof addedCard.scrollIntoView === 'function') addedCard.scrollIntoView({ block: 'nearest' })
    }
    for (const oneName of usualNamesToAdd) {
      appendElement(addBlock, 'button', 'bt-cycle-symptom-entry-add-button', '+ ' + CYCLE_ITEM_DEFINITIONS[oneName].label)
        .addEventListener('click', () => addSymptom(oneName))
    }
    // It leaves this screen, so only while nothing would be lost.
    const canLeave = addedSymptoms.length === 0
    if (otherNamesToAdd.length === 0 && !canLeave) return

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
      const menuItem = appendElement(moreMenu, 'button', 'bt-cycle-symptom-entry-more-item', CYCLE_ITEM_DEFINITIONS[oneName].label)
      menuItem.setAttribute('role', 'menuitem')
      menuItem.addEventListener('click', () => addSymptom(oneName))
    }
    if (!canLeave) return
    const lastItem = appendElement(moreMenu, 'button', 'bt-cycle-symptom-entry-more-item', notHavingPeriods.label)
    lastItem.setAttribute('role', 'menuitem')
    lastItem.addEventListener('click', () => eventCallbacks.onNotHavingPeriodsRequested())
  }

  function refreshSaveButton() {
    messageElement.textContent = ''
    saveButton.disabled = addedSymptoms.length === 0 || addedSymptoms.some(({ value }) => value === undefined)
  }

  function rerenderSymptoms() {
    symptomsElement.replaceChildren()
    addedSymptoms.forEach(appendSymptomCard)
    rerenderAddBlock()
    refreshSaveButton()
  }

  // --- Saving

  saveButton.addEventListener('click', function saveUnlessThereIsProblem() {
    const problemText = timeEntry.settleTimes()
    if (problemText) {
      // With a range it is said beside the times.
      if (chosenTimes.endedAt) return
      messageElement.textContent = problemText
      if (typeof messageElement.scrollIntoView === 'function') messageElement.scrollIntoView({ block: 'nearest' })
      return
    }
    const startTime = readStartTime()
    const endTime = chosenTimes.endedAt || null
    eventCallbacks.onSaveRequested(addedSymptoms.map(({ symptomName, value, isNotPartOfPeriod }) => ({
      item: symptomName, value, timing: endTime ? 'range' : 'specific', when: startTime, ...(endTime ? { until: endTime } : {}),
      ...(isNotPartOfPeriod && value !== CYCLE_ITEM_DEFINITIONS[symptomName].absentValue ? { isNotPartOfPeriod } : {})
    })))
  })

  prependSmallMoon(appendElement(screenContainer, 'h2', 'bt-cycle-symptom-entry-heading', editedEntry ? 'Edit symptoms' : 'New symptoms'))
  const timeCard = appendElement(screenContainer, 'div', 'bt-cycle-symptom-entry-card')
  screenContainer.appendChild(messageElement)
  const symptomsElement = appendElement(screenContainer, 'div', 'bt-cycle-symptom-entry-symptoms')
  const timeEntry = renderDateAndTimeEntry(timeCard, {
    times: chosenTimes, canHaveRange: true, endCanBeEmpty: false, rangeNotes: null, popOverParentElement: rootElement
  }, {
    onTimesChanged(changedTimes) {
      chosenTimes = changedTimes
      messageElement.textContent = ''
    }
  })
  rerenderSymptoms()

  return function cleanupCycleSymptomEntryScreen() {
    rootElement.classList.remove('bt-cycle-symptom-entry-shell')
    rootElement.replaceChildren()
  }
}
