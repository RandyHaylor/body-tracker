// Logging or changing one symptom, below the calendar (user, 2026-12-29). Every one
// works the same: when, how severe from 0 to 10, and a note. Flow has its own levels and
// "Period-related", on unless the person turns it off, and no note; an ovulation test and
// cervical mucus have their results; "Note" is only a text. Tapping a level only marks it,
// but for new flow the levels are the buttons that save (user, 2026-12-29), so they are at
// the bottom of the screen like every Save.
//
// Signature: renderSymptomEntryPanel(parentElement, panelState, { onChanged(), onDateChanged(calendarDate), onSubmitted() })
//   panelState: { itemName, editedEntry?, chosenDate, todayDate, isPeriodDay, cycleWords, screenElement,
//                 savingLevelsParentElement?: for new flow, where its levels go }
// Returns { readSymptom(): { item, value, note, when, isPeriodRelated? } or null while something
//           is missing, settleTime(): takes over a time that is still being set, for saving,
//           showDate(calendarDate), checkWhetherIsChanged(), cleanupPanel() }.

import CYCLE_ITEM_DEFINITIONS from '../../../policy/cycleItems.json' with { type: 'json' }
import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { renderSecureKeyboardForFields } from '../../../secureInput/renderSecureKeyboardForFields.js'
import { renderSecureVisibleTextField } from '../../../secureInput/renderSecureVisibleTextField.js'
import { renderDateAndTimeEntry } from '../../widgets/dateAndTimeEntry/renderDateAndTimeEntry.js'
import { readSymptomLabel } from './readSymptomLabel.js'

const QUESTION_TEXTS = { flow: 'How heavy?', ovulationTest: 'What did it show?', cervicalMucus: 'What was it like?' }
const SEVERITY_QUESTION_TEXT = 'How severe, from 0 to 10?'

// The same clock time on another day; today without an own time means now.
function moveToDate(isoTimestamp, calendarDate) {
  const movedTime = new Date(isoTimestamp || Date.now())
  const [yearNumber, monthNumber, dayNumber] = calendarDate.split('-').map(Number)
  movedTime.setFullYear(yearNumber, monthNumber - 1, dayNumber)
  return movedTime.toISOString()
}

export function renderSymptomEntryPanel(parentElement, panelState, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const { itemName, editedEntry, chosenDate, todayDate, isPeriodDay, cycleWords, screenElement } = panelState
  const { choices, isNumeric, isOnlyText, absentValue } = CYCLE_ITEM_DEFINITIONS[itemName]
  const isFlow = itemName === 'flow'
  const levelsSave = Boolean(panelState.savingLevelsParentElement)
  const formerNote = (editedEntry && editedEntry.note) || ''
  let chosenValue = editedEntry ? editedEntry.value : null
  let isPeriodRelated = isFlow && (editedEntry ? isPeriodDay : true)
  // null: now.
  let startedAt = editedEntry ? editedEntry.when : chosenDate === todayDate ? null : moveToDate(null, chosenDate)
  let isChanged = false

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }
  function noteChange() {
    isChanged = true
    eventCallbacks.onChanged()
  }

  const panelElement = appendElement(parentElement, 'section', 'bt-cycle-entry-panel')
  const headerElement = appendElement(panelElement, 'div', 'bt-cycle-entry-panel-header')
  appendElement(headerElement, 'h3', 'bt-cycle-entry-panel-title', readSymptomLabel(itemName, cycleWords))
  const timeEntry = renderDateAndTimeEntry(appendElement(headerElement, 'div', 'bt-cycle-entry-panel-time'), {
    times: { startedAt }, canHaveRange: false, rangeNotes: null, popOverParentElement: screenElement
  }, {
    onTimesChanged(changedTimes) {
      startedAt = changedTimes.startedAt
      noteChange()
      eventCallbacks.onDateChanged(startedAt ? convertIsoTimestampToLocalCalendarDateString(startedAt) : todayDate)
    }
  })

  if (isFlow) appendPeriodRelatedSwitch()
  if (!isOnlyText) {
    const levelsParentElement = panelState.savingLevelsParentElement || panelElement
    appendElement(levelsParentElement, 'p', 'bt-cycle-entry-panel-question', isNumeric ? SEVERITY_QUESTION_TEXT : QUESTION_TEXTS[itemName])
    const levelsElement = appendElement(levelsParentElement, 'div', 'bt-cycle-entry-levels' + (isNumeric ? ' bt-cycle-entry-levels--numbers' : '') + (isFlow ? ' bt-cycle-entry-levels--flow' : ''))
    // Flow that was not there is nothing to log; a level of 0 is.
    const shownChoices = choices.filter(([choiceValue]) => !isFlow || choiceValue !== absentValue)
    for (const [choiceValue, choiceLabel] of shownChoices) {
      const levelButton = appendElement(levelsElement, 'button', 'bt-cycle-entry-level-button' + (levelsSave ? ' bt-cycle-entry-level-button--saves' : ''), choiceLabel)
      if (levelsSave) {
        levelButton.addEventListener('click', function saveLevel() {
          chosenValue = choiceValue
          eventCallbacks.onSubmitted()
        })
        continue
      }
      levelButton.setAttribute('aria-pressed', String(choiceValue === chosenValue))
      levelButton.addEventListener('click', function markLevel() {
        chosenValue = choiceValue
        for (const oneButton of levelsElement.children) oneButton.setAttribute('aria-pressed', String(oneButton === levelButton))
        noteChange()
      })
    }
  }

  function appendPeriodRelatedSwitch() {
    const switchRow = appendElement(panelElement, 'div', 'bt-cycle-entry-switch-row')
    const switchName = cycleWords.period + '-related'
    appendElement(switchRow, 'span', '', switchName)
    const switchButton = appendElement(switchRow, 'button', 'bt-date-and-time-entry-switch')
    switchButton.setAttribute('role', 'switch')
    switchButton.setAttribute('aria-label', switchName)
    switchButton.setAttribute('aria-checked', String(isPeriodRelated))
    switchButton.addEventListener('click', function changePeriodRelated() {
      isPeriodRelated = !isPeriodRelated
      switchButton.setAttribute('aria-checked', String(isPeriodRelated))
      noteChange()
    })
  }

  const noteField = isFlow ? null : renderSecureVisibleTextField(appendElement(panelElement, 'div', 'bt-cycle-entry-note'), {
    placeholder: isOnlyText ? 'Write a note' : '+ Add a note', allowsLineBreaks: true, onContentChanged: noteChange
  })
  appendElement(panelElement, 'p', 'bt-cycle-overview-note', 'Tap another day in the calendar to change the date.')
  if (noteField && formerNote) noteField.fieldRegistration.appendCharacter(formerNote)
  isChanged = false
  const cleanupKeyboard = noteField && renderSecureKeyboardForFields(screenElement, [noteField])

  return {
    readSymptom() {
      const noteText = noteField ? noteField.readBufferedContent().trim() : formerNote
      if (isOnlyText ? !noteText : chosenValue === null) return null
      return {
        item: itemName, value: isOnlyText ? '' : chosenValue, ...(noteText ? { note: noteText } : {}),
        when: startedAt || new Date().toISOString(), ...(isFlow ? { isPeriodRelated } : {})
      }
    },
    settleTime: () => timeEntry.settleTimes(),
    showDate(calendarDate) {
      startedAt = calendarDate === todayDate && !editedEntry ? null : moveToDate(startedAt, calendarDate)
      if (startedAt && new Date(startedAt).getTime() > Date.now()) startedAt = null
      timeEntry.showTimes({ startedAt })
      noteChange()
    },
    checkWhetherIsChanged: () => isChanged,
    cleanupPanel() {
      if (noteField) {
        cleanupKeyboard()
        noteField.destroy()
      }
      panelElement.remove()
    }
  }
}
