// A date and time to change, or a start "to" an end. Tapping one opens a panel
// with its month, day, year, hour and minute (user, 2026-12-27). Nothing here
// may move while a time is being set: every line keeps its room.
//
// Signature: renderDateAndTimeEntry(parentElement, entryOptions, { onTimesChanged(times) })
//   times:        { startedAt: ISO or null for now,
//                   endedAt: ISO, null for no end yet, undefined without a range,
//                   endIsAutomatic?: the entry got its end by itself }
//   entryOptions: { times, canHaveRange: shows the "Time range" switch, endCanBeEmpty,
//                   rangeNotes: null, or { whileOpen, afterAutomaticEnd }: texts
//                     about the automatic end, shown while there is a range,
//                   accessibleName?: said before "start" and "end",
//                   popOverParentElement: the screen, for "Set hour" and the like }
// onTimesChanged is called once a time is set: on OK, when the other time is
// opened, by the switch, "No end yet" and settleTimes, not at every step.
// Returns { showTimes(times), readTimes(): as shown now,
//           settleTimes(): takes over an open panel, for saving. Returns what is
//             wrong with the times, or null; with a range it also shows it }.

import { formatMonthAndYear } from '../../formatting/formatMonthAndYear.js'
import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { renderCalendarDayPicker } from '../calendarDayPicker/renderCalendarDayPicker.js'
import { openNumberPopOver } from '../setValuePopOver/openNumberPopOver.js'
import { renderSetValuePopOver } from '../setValuePopOver/renderSetValuePopOver.js'
import { renderFieldWithArrows } from '../spinningField/renderFieldWithArrows.js'
import { renderSpinningField } from '../spinningField/renderSpinningField.js'
import { describeDateAndTimeParts } from './describeDateAndTimeParts.js'
import { describeTimesProblem } from './describeTimesProblem.js'
import { limitTimeToNow } from './limitTimeToNow.js'
import { listTimeFieldDefinitions } from './listTimeFieldDefinitions.js'
import { moveTimePart } from './moveTimePart.js'
import { moveTypedHourToMorning } from './moveTypedHourToMorning.js'
import { readCurrentMinute } from './readCurrentMinute.js'

const TIME_NAMES = ['startedAt', 'endedAt']
const EMPTY_TIME_PARTS = ['--/--,', '--:--']
// Decides how much room the line for problems keeps.
const LONGEST_PROBLEM_TEXT = 'The end must be later than the start.'
const UNSEEN_CLASS_NAME = 'bt-date-and-time-entry--unseen'
const FIELD_ROW_HEIGHT = 78
const MONTH_WHEEL_ROW_HEIGHT = 38
const EARLIEST_CALENDAR_DATE = '0001-01-01'

export function renderDateAndTimeEntry(parentElement, entryOptions, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const { canHaveRange, endCanBeEmpty, rangeNotes, accessibleName = '', popOverParentElement } = entryOptions
  let shownTimes = { ...entryOptions.times }
  // 'startedAt' or 'endedAt' while its panel is open.
  let openedName = null
  // Something was set that onTimesChanged was not told yet.
  let hasUntoldChange = false
  // An end that was only just added is not called wrong yet.
  let problemIsShown = false

  function appendElement(containerElement, tagName, className, ...textContents) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    createdElement.append(...textContents)
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const isRange = () => shownTimes.endedAt !== undefined
  const readTime = (timeName) => shownTimes[timeName] || readCurrentMinute()
  // An end that came by itself follows the start and is never wrong.
  const readProblem = () => describeTimesProblem({
    startedAt: readTime('startedAt'), endedAt: shownTimes.endIsAutomatic ? null : shownTimes.endedAt
  }, readCurrentMinute())

  // --- What there is

  const entryElement = appendElement(parentElement, 'div', 'bt-date-and-time-entry')
  const timesRow = appendElement(entryElement, 'div', 'bt-date-and-time-entry-times')
  const timeButtons = {}
  let toElement = null
  for (const timeName of TIME_NAMES) {
    if (timeName === 'endedAt') toElement = appendElement(timesRow, 'span', '', 'to')
    const timeButton = appendElement(timesRow, 'button', 'bt-date-and-time-entry-button')
    timeButton.setAttribute('data-time-name', timeName)
    timeButton.setAttribute('aria-description', (accessibleName ? accessibleName + ', ' : '') + (timeName === 'startedAt' ? 'start' : 'end'))
    timeButton.addEventListener('click', () => openPanel(openedName === timeName ? null : timeName))
    timeButtons[timeName] = timeButton
  }

  const lineElement = appendElement(entryElement, 'div', 'bt-date-and-time-entry-line')
  lineElement.setAttribute('data-longest-text', LONGEST_PROBLEM_TEXT)
  const problemElement = appendElement(lineElement, 'p', 'bt-date-and-time-entry-problem')
  problemElement.setAttribute('role', 'status')
  const hintElement = rangeNotes && appendElement(lineElement, 'p', 'bt-date-and-time-entry-hint', 'You can leave ')
  if (hintElement) {
    appendElement(hintElement, 'span', 'bt-date-and-time-entry-empty-time', EMPTY_TIME_PARTS.join(' '))
    hintElement.append(' empty and update the end time later.')
  }

  const bottomRow = appendElement(entryElement, 'div', 'bt-date-and-time-entry-bottom')
  const notesElement = rangeNotes && appendElement(bottomRow, 'div', 'bt-date-and-time-entry-notes')
  const openNoteElement = rangeNotes && appendElement(notesElement, 'p', 'bt-date-and-time-entry-note', rangeNotes.whileOpen)
  const endedNoteElement = rangeNotes && appendElement(notesElement, 'p', 'bt-date-and-time-entry-note bt-date-and-time-entry-note--ended', rangeNotes.afterAutomaticEnd)
  const rangeSwitch = canHaveRange ? appendElement(bottomRow, 'button', 'bt-date-and-time-entry-switch', 'Time range') : null
  if (rangeSwitch) {
    rangeSwitch.setAttribute('role', 'switch')
    rangeSwitch.addEventListener('click', toggleRange)
  }

  const panelElement = appendElement(entryElement, 'div', 'bt-date-and-time-entry-panel')
  const fieldDefinitions = listTimeFieldDefinitions({ readShownTime: () => readTime(openedName) })
  const timeFields = fieldDefinitions.map(function appendTimeField(oneDefinition) {
    const { partName, rowName } = oneDefinition
    const rowElement = panelElement.querySelector('[data-row="' + rowName + '"]') || appendElement(panelElement, 'div', 'bt-date-and-time-entry-fields')
    rowElement.setAttribute('data-row', rowName)
    const timeField = renderFieldWithArrows(rowElement, {
      ...oneDefinition, startIndex: 0, rowHeight: FIELD_ROW_HEIGHT, sideRowCount: 2
    }, { onSettled: takeOverFields, onTapped: () => setInPopOver(oneDefinition, timeField) })
    timeField.fieldBoxElement.setAttribute('data-time-part', partName)
    return { ...oneDefinition, ...timeField }
  })
  const lastRow = appendElement(panelElement, 'div', 'bt-date-and-time-entry-last-row bt-fixed-bottom-action-bar bt-fixed-bottom-action-bar--in-page')
  function appendLastButton(buttonText, extraClassName, handleTap) {
    const lastButton = appendElement(lastRow, 'button', 'bt-date-and-time-entry-last-button' + extraClassName, buttonText)
    lastButton.addEventListener('click', handleTap)
    return lastButton
  }
  appendLastButton('Now', '', () => setOpenedTime(openedName === 'startedAt' ? null : readCurrentMinute()))
  const noEndButton = appendLastButton('No end yet', '', function takeEndBack() {
    setOpenedTime(null)
    openedName = null
    rerenderEntry()
    tellChange()
  })
  appendLastButton('OK', ' bt-date-and-time-entry-last-button--main', function acceptTime() {
    takeOverFields()
    // Here the time on the fields is chosen, also for an end that was empty.
    if (openedName === 'endedAt' && shownTimes.endedAt === null) setOpenedTime(readTime('endedAt'))
    openPanel(null)
  })

  // --- Showing it

  function rerenderEntry() {
    for (const timeName of TIME_NAMES) {
      const timeParts = timeName === 'endedAt' && !shownTimes.endedAt ? EMPTY_TIME_PARTS : describeDateAndTimeParts(readTime(timeName))
      const [dateElement, clockElement] = timeParts.map((oneText) => appendElement(timeButtons[timeName], 'span', '', oneText))
      clockElement.append(' ▾')
      timeButtons[timeName].replaceChildren(dateElement, ' ', clockElement)
      timeButtons[timeName].setAttribute('aria-expanded', String(openedName === timeName))
    }
    const problemText = (isRange() && problemIsShown && readProblem()) || ''
    if (problemElement.textContent !== problemText) problemElement.textContent = problemText
    if (rangeNotes) {
      hintElement.classList.toggle(UNSEEN_CLASS_NAME, problemText !== '')
      openNoteElement.classList.toggle(UNSEEN_CLASS_NAME, Boolean(shownTimes.endIsAutomatic))
      endedNoteElement.classList.toggle(UNSEEN_CLASS_NAME, !shownTimes.endIsAutomatic)
    }
    timeButtons.endedAt.hidden = toElement.hidden = lineElement.hidden = !isRange()
    timesRow.classList.toggle('bt-date-and-time-entry-times--one', !isRange())
    bottomRow.hidden = !isRange() || (!rangeNotes && !rangeSwitch)
    if (rangeSwitch) {
      rangeSwitch.setAttribute('aria-checked', String(isRange()))
      // Beside a single time. Moved only when needed, so it keeps the focus.
      const switchRow = isRange() ? bottomRow : timesRow
      if (rangeSwitch.parentElement !== switchRow) {
        const hadFocus = ownerDocument.activeElement === rangeSwitch
        switchRow.appendChild(rangeSwitch)
        if (hadFocus) rangeSwitch.focus({ preventScroll: true })
      }
    }
    panelElement.hidden = openedName === null
    noEndButton.hidden = openedName !== 'endedAt' || !endCanBeEmpty
  }
  function showTimeOnFields() {
    if (openedName) for (const oneField of timeFields) oneField.showIndex(oneField.readIndexOf(readTime(openedName)))
  }

  // --- Changing it

  // null: now for the start, no end yet for the end.
  function setOpenedTime(changedTime) {
    shownTimes = { ...shownTimes, [openedName]: changedTime }
    if (openedName === 'endedAt') shownTimes.endIsAutomatic = false
    hasUntoldChange = true
    problemIsShown = true
    showTimeOnFields()
    rerenderEntry()
  }

  // Takes over what the fields show. A time that stays the same is not set.
  function takeOverFields() {
    if (!openedName) return
    for (const oneField of timeFields) oneField.finishMove()
    const formerTime = readTime(openedName)
    const changedTime = timeFields.reduce((oneTime, oneField) => (
      oneField.readIndex() === oneField.readIndexOf(oneTime) ? oneTime : moveTimePart(oneTime, ...oneField.readMovedPart(oneTime, oneField.readIndex()))
    ), formerTime)
    const limitedTime = limitTimeToNow(changedTime, readCurrentMinute())
    if (changedTime !== formerTime && limitedTime !== formerTime) setOpenedTime(limitedTime)
    else showTimeOnFields()
  }

  function setPickedPart(partName, partNumber, wasTyped) {
    takeOverFields()
    let pickedTime = moveTimePart(readTime(openedName), partName, partNumber)
    if (wasTyped && partName === 'hour') pickedTime = moveTypedHourToMorning(pickedTime, readCurrentMinute())
    setOpenedTime(limitTimeToNow(pickedTime, readCurrentMinute()))
  }

  function tellChange() {
    if (!hasUntoldChange) return
    hasUntoldChange = false
    eventCallbacks.onTimesChanged({ startedAt: shownTimes.startedAt, endedAt: shownTimes.endedAt })
  }

  function openPanel(timeName) {
    takeOverFields()
    // May show other times, so it comes before the other panel opens.
    openedName = null
    rerenderEntry()
    tellChange()
    openedName = timeName
    showTimeOnFields()
    rerenderEntry()
    // With OK. The page only scrolls where the panel does not fit (user, 2026-12-27).
    if (openedName && typeof panelElement.scrollIntoView === 'function') panelElement.scrollIntoView({ block: 'nearest' })
  }

  function toggleRange() {
    takeOverFields()
    if (openedName === 'endedAt') openedName = null
    const addedEnd = endCanBeEmpty ? null : readTime('startedAt')
    shownTimes = { startedAt: shownTimes.startedAt, endedAt: isRange() ? undefined : addedEnd }
    problemIsShown = false
    hasUntoldChange = true
    rerenderEntry()
    tellChange()
  }

  // --- The pop-overs

  function setInPopOver(fieldDefinition, timeField) {
    const { partName, accessibleName: partLabel, typing } = fieldDefinition
    takeOverFields()
    if (partName === 'half') {
      timeField.changeBy(timeField.readIndex() === 0 ? 1 : -1)
      return
    }
    const titleText = 'Set ' + partLabel.toLowerCase()
    timeField.fieldBoxElement.classList.add('bt-field-with-arrows-box--being-set')
    function onClosed() {
      timeField.fieldBoxElement.classList.remove('bt-field-with-arrows-box--being-set')
      timeField.fieldElement.focus({ preventScroll: true })
    }

    if (typing) {
      openNumberPopOver(popOverParentElement, { titleText, shownText: fieldDefinition.describeValue(timeField.readIndex()), ...typing() }, {
        onNumberChosen(typedNumber) { setPickedPart(partName, typing().readPartNumber(typedNumber), true) },
        onClosed
      })
      return
    }
    if (partName === 'month') {
      const { bodyElement, closePopOver } = renderSetValuePopOver(popOverParentElement, { titleText, hasOkButton: true }, {
        onAccepted() {
          monthWheel.finishMove()
          setPickedPart('month', monthWheel.readIndex())
          closePopOver()
        },
        onClosed
      })
      const monthWheel = renderSpinningField(appendElement(bodyElement, 'div', 'bt-set-value-pop-over-wheel'), {
        ...fieldDefinition, describeValue: fieldDefinition.describeValueInFull, startIndex: timeField.readIndex(),
        rowHeight: MONTH_WHEEL_ROW_HEIGHT, sideRowCount: 4
      }, { onSettled() {}, onTapped: (rowsAbove) => monthWheel.changeBy(rowsAbove) })
      return
    }
    const shownDate = convertIsoTimestampToLocalCalendarDateString(readTime(openedName))
    const { bodyElement, showNote, closePopOver } = renderSetValuePopOver(popOverParentElement, { titleText, hasOkButton: false }, { onClosed })
    showNote(formatMonthAndYear(shownDate))
    renderCalendarDayPicker(bodyElement, {
      selectedDate: shownDate, minimumDate: EARLIEST_CALENDAR_DATE,
      maximumDate: convertIsoTimestampToLocalCalendarDateString(readCurrentMinute()), hasOnlyOneMonth: true
    }, {
      onDaySelected(calendarDate) {
        setPickedPart('day', Number(calendarDate.slice(-2)))
        closePopOver()
      }
    })
  }

  rerenderEntry()

  return {
    showTimes(times) {
      shownTimes = { ...times }
      hasUntoldChange = false
      if (openedName === 'endedAt' && !isRange()) openedName = null
      showTimeOnFields()
      rerenderEntry()
    },
    readTimes: () => ({ startedAt: shownTimes.startedAt, endedAt: shownTimes.endedAt }),
    settleTimes() {
      openPanel(null)
      problemIsShown = true
      rerenderEntry()
      const problemText = readProblem()
      if (problemText && typeof lineElement.scrollIntoView === 'function') lineElement.scrollIntoView({ block: 'nearest' })
      return problemText
    }
  }
}
