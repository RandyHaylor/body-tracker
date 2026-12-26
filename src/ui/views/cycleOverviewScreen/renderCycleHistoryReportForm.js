// Reports, Generate report: the "Cycle history" report as a password-protected
// file (specification 2026-12-04). The user picks the dates and what to
// include. A password is always required and may not be the app passcode, so
// sharing a report never gives away the key to everything else.
//
// Signature: renderCycleHistoryReportForm(parentElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cyclePhases, listedItems, todayDate }
//   eventCallbacks:   { onReportFileReady({ fileName, mimeType, fileBytes }),
//                       checkWhetherIsAppPasscode(password) }
// Returns a cleanup function.

import { addCalendarDaysToDateString } from '../../../cycles/addCalendarDaysToDateString.js'
import { buildCycleHistoryReport } from '../../../report/buildCycleHistoryReport.js'
import { createCycleHistoryFile } from '../../../report/createCycleHistoryFile.js'
import { describeFilePasswordProblem } from '../../../report/describeFilePasswordProblem.js'
import { renderSecureKeyboardForFields } from '../../../secureInput/renderSecureKeyboardForFields.js'
import { renderSecureMaskedPasswordField } from '../../../secureInput/renderSecureMaskedPasswordField.js'
import { formatCalendarDateRange } from '../../formatting/formatCalendarDateRange.js'
import { renderCalendarDayPicker } from '../../widgets/calendarDayPicker/renderCalendarDayPicker.js'

const FILE_FORMATS = [['pdf', 'PDF'], ['archive', 'Archive']]
const FORMAT_HELP_TEXTS = {
  pdf: 'Opens in a normal PDF reader, which asks for the password.',
  archive: 'A table in an encrypted zip file. On Windows it needs a program like 7-Zip.'
}
// Only keeps the month arrows from going back forever.
const EARLIEST_DATE_DAYS_AGO = 3650

export function renderCycleHistoryReportForm(parentElement, applicationState, eventCallbacks) {
  const ownerDocument = parentElement.ownerDocument
  const { cycle, cyclePhases, listedItems, todayDate } = applicationState
  const knownDates = listedItems.map((oneItem) => oneItem.firstDate).concat((cycle.periods || []).map((onePeriod) => onePeriod.startDate)).sort()
  const chosenDates = { Start: knownDates[0] || todayDate, End: todayDate }
  let openedDateName = null
  let fileFormat = 'pdf'
  let isCreating = false

  const choicesByKey = new Map([['cycles', { choiceName: 'Periods & cycle lengths', groupName: 'Cycle', entryCount: null }]])
  for (const oneItem of listedItems) {
    const formerChoice = choicesByKey.get(oneItem.symptomKey)
    choicesByKey.set(oneItem.symptomKey, {
      choiceName: oneItem.symptomName,
      groupName: oneItem.symptomKey.startsWith('cycle ') ? 'Cycle' : 'General symptoms',
      entryCount: (formerChoice ? formerChoice.entryCount : 0) + 1
    })
  }
  const includedKeys = new Set(choicesByKey.keys())

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const formElement = appendElement(parentElement, 'div', 'bt-cycle-overview-days-tab')
  const datesCard = appendElement(formElement, 'div', 'bt-cycle-overview-card')
  const includeCard = appendElement(formElement, 'div', 'bt-cycle-overview-card')
  const protectionCard = appendElement(formElement, 'div', 'bt-cycle-overview-card')

  function rerenderDates() {
    datesCard.replaceChildren()
    appendElement(datesCard, 'h3', 'bt-cycle-overview-day-title', 'Cycle history report')
    for (const oneDateName of ['Start', 'End']) {
      const dateRow = appendElement(datesCard, 'div', 'bt-cycle-settings-row')
      appendElement(dateRow, 'span', '', oneDateName)
      const shownDate = chosenDates[oneDateName]
      appendElement(dateRow, 'button', 'bt-cycle-symptom-entry-small-button', formatCalendarDateRange(shownDate, shownDate) + ', ' + shownDate.slice(0, 4) + ' ▾')
        .addEventListener('click', function toggleDatePicker() {
          openedDateName = openedDateName === oneDateName ? null : oneDateName
          rerenderDates()
        })
      if (openedDateName !== oneDateName) continue
      renderCalendarDayPicker(datesCard, {
        selectedDate: shownDate,
        minimumDate: oneDateName === 'Start' ? addCalendarDaysToDateString(todayDate, -EARLIEST_DATE_DAYS_AGO) : chosenDates.Start,
        maximumDate: oneDateName === 'Start' ? chosenDates.End : todayDate
      }, {
        onDaySelected(calendarDate) {
          chosenDates[oneDateName] = calendarDate
          openedDateName = null
          rerenderDates()
        }
      })
    }
  }

  for (const oneGroupName of ['Cycle', 'General symptoms']) {
    const choicesOfGroup = [...choicesByKey].filter(([, oneChoice]) => oneChoice.groupName === oneGroupName)
    if (choicesOfGroup.length === 0) continue
    appendElement(includeCard, 'h3', 'bt-cycle-overview-panel-label', 'Include · ' + oneGroupName)
    for (const [choiceKey, { choiceName, entryCount }] of choicesOfGroup) {
      const choiceRow = appendElement(includeCard, 'div', 'bt-cycle-settings-row')
      appendElement(choiceRow, 'span', '', choiceName + (entryCount === null ? '' : ' (' + entryCount + ')'))
      const choiceSwitch = appendElement(choiceRow, 'button', 'bt-cycle-settings-switch')
      choiceSwitch.setAttribute('role', 'switch')
      choiceSwitch.setAttribute('aria-label', choiceName)
      choiceSwitch.setAttribute('aria-checked', 'true')
      choiceSwitch.addEventListener('click', function toggleIncluded() {
        if (includedKeys.has(choiceKey)) includedKeys.delete(choiceKey)
        else includedKeys.add(choiceKey)
        choiceSwitch.setAttribute('aria-checked', String(includedKeys.has(choiceKey)))
      })
    }
  }

  appendElement(protectionCard, 'h3', 'bt-cycle-overview-panel-label', 'Password-protected file')
  const formatRow = appendElement(protectionCard, 'div', 'bt-cycle-symptom-entry-choice-row')
  const formatHelp = appendElement(protectionCard, 'p', 'bt-cycle-overview-note', FORMAT_HELP_TEXTS[fileFormat])
  const formatButtons = FILE_FORMATS.map(([formatName, formatLabel]) => {
    const formatButton = appendElement(formatRow, 'button', 'bt-cycle-symptom-entry-choice-button', formatLabel)
    formatButton.setAttribute('aria-pressed', String(formatName === fileFormat))
    formatButton.addEventListener('click', function chooseFormat() {
      fileFormat = formatName
      formatHelp.textContent = FORMAT_HELP_TEXTS[fileFormat]
      for (const otherButton of formatButtons) otherButton.setAttribute('aria-pressed', String(otherButton === formatButton))
    })
    return formatButton
  })
  const passwordField = renderSecureMaskedPasswordField(appendElement(protectionCard, 'div', ''), { placeholder: 'Password for this report' })
  const repeatedPasswordField = renderSecureMaskedPasswordField(appendElement(protectionCard, 'div', ''), { placeholder: 'Repeat the password' })
  const messageElement = appendElement(protectionCard, 'p', 'bt-cycle-overview-note')
  messageElement.setAttribute('role', 'status')

  const createButton = appendElement(protectionCard, 'button', 'bt-cycle-overview-add-button', 'Create report')
  createButton.addEventListener('click', async function createReport() {
    if (isCreating) return
    const password = passwordField.readBufferedContent()
    const problemText = includedKeys.size === 0
      ? 'Choose something to include.'
      : describeFilePasswordProblem(password, repeatedPasswordField.readBufferedContent(), eventCallbacks.checkWhetherIsAppPasscode)
    if (problemText) {
      messageElement.textContent = problemText
      return
    }
    isCreating = true
    createButton.disabled = true
    messageElement.textContent = 'Creating the report…'
    try {
      const report = buildCycleHistoryReport({
        cycle, cyclePhases, listedItems, includedKeys, startDate: chosenDates.Start, endDate: chosenDates.End, todayDate
      })
      eventCallbacks.onReportFileReady(await createCycleHistoryFile(report, fileFormat, password))
      passwordField.clearBuffer()
      repeatedPasswordField.clearBuffer()
      messageElement.textContent = 'Report created. Give the password separately from the file, for example by phone, never in the same email.'
    } catch (creationError) {
      console.error('Creating the report failed:', creationError)
      messageElement.textContent = 'The report could not be created. Nothing was saved.'
    }
    isCreating = false
    createButton.disabled = false
  })
  const cleanupKeyboard = renderSecureKeyboardForFields(formElement, [passwordField, repeatedPasswordField])
  rerenderDates()

  return function cleanupCycleHistoryReportForm() {
    cleanupKeyboard()
    passwordField.destroy()
    repeatedPasswordField.destroy()
    formElement.remove()
  }
}
