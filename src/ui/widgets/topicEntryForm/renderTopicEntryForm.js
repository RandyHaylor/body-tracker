// When a topic entry was and what belongs to it, for a new entry and a changed
// one (user, 2026-12-27):
//   - One date and time. If the topic allows it, a time range, whose end can stay
//     empty: the entry is then still open, until the auto-end time.
//   - Nothing is on it until it is added with a button. While there is a range,
//     each symptom can be added more than once and has its own time: the whole
//     time, a time or a time range, inside those of the entry.
//   - Changing the entry's times never takes a symptom off. If it changes times
//     of symptoms, it asks first.
//
// Signature: renderTopicEntryForm(formElement, { entry, detailTemplates, canHaveRange,
//                                  autoEndMinutes, temperatureUnit }, { questionElement })
//   entry:           { timestamp, until, details } (see readTopicEntryTimes)
//   detailTemplates: [{ name, enabledFields }] of the topic
//   questionElement: where questions and the app's keyboard are shown
// Returns { readEntryFields(): { timestamp, until?, autoEndMinutes?, details }, or
//           null if there is a problem or a question on the screen,
//           cleanupTopicEntryForm() }.

import { renderSecureKeyboardForFields } from '../../../secureInput/renderSecureKeyboardForFields.js'
import { fitDetailsIntoEntryTimes } from '../../../topics/fitDetailsIntoEntryTimes.js'
import { readTopicEntryTimes } from '../../../topics/readTopicEntryTimes.js'
import { describeAutomaticEnd } from '../../formatting/describeAutomaticEnd.js'
import { renderConfirmationOverlay } from '../confirmationOverlay/renderConfirmationOverlay.js'
import { readCurrentMinute } from '../dateAndTimeRows/readCurrentMinute.js'
import { renderDateAndTimeRows } from '../dateAndTimeRows/renderDateAndTimeRows.js'
import { describeTimeChanges } from './describeTimeChanges.js'
import { renderTopicEntrySymptom } from './renderTopicEntrySymptom.js'

const readMinute = (isoTimestamp) => Math.floor(new Date(isoTimestamp).getTime() / 60000)

function describeTimesProblem({ timestamp, until }) {
  const nowMinute = readMinute(new Date())
  if ([timestamp, until].some((oneTime) => oneTime && readMinute(oneTime) > nowMinute)) return 'This time has not come yet.'
  if (until && readMinute(until) <= readMinute(timestamp)) return 'The second time must be later than the first.'
  return null
}

export function renderTopicEntryForm(formElement, { entry, detailTemplates, canHaveRange, autoEndMinutes, temperatureUnit }, { questionElement }) {
  const ownerDocument = formElement.ownerDocument
  // The times symptoms fit into. until: null while the user gave no end.
  let acceptedTimes = { timestamp: entry.timestamp, until: entry.until }
  // Shown but not possible, for example an end before the start.
  let timesProblemText = null
  let shownSymptoms = []
  let questionIsOpen = false

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    containerElement.appendChild(createdElement)
    return createdElement
  }

  const contentElement = appendElement(formElement, 'div', 'bt-topic-entry-form-content')
  const timesElement = appendElement(contentElement, 'div', 'bt-topic-entry-form-times')
  const rowsHostElement = appendElement(timesElement, 'div', '')
  const automaticEndElement = appendElement(timesElement, 'p', 'bt-topic-entry-form-automatic-end')
  const messageElement = appendElement(contentElement, 'p', 'bt-topic-entry-form-message', '')
  messageElement.setAttribute('role', 'status')
  const symptomsElement = appendElement(contentElement, 'div', 'bt-topic-entry-form-symptoms')
  const addBlock = appendElement(formElement, 'div', 'bt-topic-entry-form-add-block')

  const isRange = () => acceptedTimes.until !== undefined
  const readSpan = (times) => readTopicEntryTimes({ ...times, autoEndMinutes, details: [] })
  // An end the entry got by itself is shown like any other, with a note.
  function listShownTimes(times) {
    const { endedAt, isOpen } = readSpan(times)
    return { startedAt: times.timestamp, endedAt: times.until === null && !isOpen ? endedAt : times.until }
  }
  function showWhetherEndIsAutomatic() {
    automaticEndElement.hidden = !readSpan(acceptedTimes).endIsAutomatic
    automaticEndElement.textContent = describeAutomaticEnd(autoEndMinutes) + '. Change the end if it was another time.'
  }
  // A symptom gets the time it is now, or for an entry in the past its start.
  const suggestTime = () => (readSpan(acceptedTimes).isOpen ? readCurrentMinute() : acceptedTimes.timestamp)

  function showMessage(messageText) {
    messageElement.textContent = messageText || ''
    if (messageText && typeof messageElement.scrollIntoView === 'function') messageElement.scrollIntoView({ block: 'nearest' })
  }

  function askThenContinue(questionText, continueAfterYes, continueAfterNo) {
    questionIsOpen = true
    const removeQuestion = renderConfirmationOverlay(questionElement, { message: questionText, positive: true }, {
      onConfirmed() { closeQuestion(continueAfterYes) },
      onCancelled() { closeQuestion(continueAfterNo) }
    })
    function closeQuestion(continueAfterwards) {
      questionIsOpen = false
      removeQuestion()
      continueAfterwards()
    }
  }

  // --- The symptoms

  const listDetails = () => shownSymptoms.map((oneSymptom) => oneSymptom.readDetail())

  function rerenderAddBlock() {
    addBlock.replaceChildren()
    const addableTemplates = detailTemplates.filter(({ name }) => isRange() || !shownSymptoms.some((oneSymptom) => oneSymptom.detailName === name))
    addBlock.hidden = addableTemplates.length === 0
    for (const { name, enabledFields } of addableTemplates) {
      appendElement(addBlock, 'button', 'bt-topic-entry-form-add-button', '+ ' + name).addEventListener('click', function addSymptom() {
        const { numeric, text } = enabledFields
        appendSymptom({
          detailName: name,
          ...(numeric?.enabled && !numeric.isTemperature ? { numericValue: Number(numeric.defaultValue) || 0 } : {}),
          ...(text?.enabled && text.defaultValue ? { textValue: String(text.defaultValue) } : {}),
          ...(isRange() ? { timing: 'whole' } : {})
        })
        rerenderAddBlock()
        const { symptomElement } = shownSymptoms.at(-1)
        if (typeof symptomElement.scrollIntoView === 'function') symptomElement.scrollIntoView({ block: 'nearest' })
      })
    }
  }

  function removeSymptom(symptomToRemove) {
    symptomToRemove.removeSymptom()
    shownSymptoms = shownSymptoms.filter((oneSymptom) => oneSymptom !== symptomToRemove)
  }

  function appendSymptom(detail) {
    const matchingTemplate = detailTemplates.find((oneTemplate) => oneTemplate.name === detail.detailName)
    const shownSymptom = {
      detailName: detail.detailName,
      ...renderTopicEntrySymptom(symptomsElement, {
        detail, enabledFields: matchingTemplate && matchingTemplate.enabledFields, temperatureUnit, suggestTime
      }, {
        onRemoveRequested() {
          removeSymptom(shownSymptom)
          showMessage(timesProblemText)
          rerenderAddBlock()
        },
        onChanged() { showMessage(timesProblemText) }
      })
    }
    shownSymptoms.push(shownSymptom)
  }

  // --- The times of the entry

  function takeTimesOffSymptoms() {
    const keptContents = new Set()
    for (const oneSymptom of [...shownSymptoms]) {
      oneSymptom.setTimes({})
      const contentText = JSON.stringify(oneSymptom.readDetail())
      // One that is still empty may become something else.
      if (contentText !== 'null' && keptContents.has(contentText)) removeSymptom(oneSymptom)
      keptContents.add(contentText)
    }
  }

  function acceptTimes(changedTimes) {
    acceptedTimes = changedTimes
    timeRows.showTimes(listShownTimes(acceptedTimes))
    showWhetherEndIsAutomatic()
    rerenderAddBlock()
  }
  const showFormerTimes = () => timeRows.showTimes(listShownTimes(acceptedTimes))

  function turnRangeOff(changedTimes) {
    const timedCount = listDetails().filter((oneDetail) => oneDetail && (oneDetail.timing === 'time' || oneDetail.timing === 'range')).length
    function applyChange() {
      takeTimesOffSymptoms()
      acceptTimes(changedTimes)
    }
    if (timedCount === 0) applyChange()
    else {
      askThenContinue(timedCount === 1
        ? 'The time of 1 symptom will be removed. The symptom stays. Are you sure?'
        : 'The times of ' + timedCount + ' symptoms will be removed. The symptoms stay. Are you sure?', applyChange, showFormerTimes)
    }
  }

  function changeRange(changedTimes) {
    if (!isRange()) {
      for (const oneSymptom of shownSymptoms) oneSymptom.setTimes({ timing: 'whole' })
      acceptTimes(changedTimes)
      return
    }
    const timedSymptoms = shownSymptoms.filter((oneSymptom) => oneSymptom.readDetail())
    const { details, changes } = fitDetailsIntoEntryTimes(timedSymptoms.map((oneSymptom) => oneSymptom.readDetail()), readSpan(changedTimes))
    function applyChange() {
      if (changes.length > 0) timedSymptoms.forEach((oneSymptom, symptomIndex) => oneSymptom.setTimes(details[symptomIndex]))
      acceptTimes(changedTimes)
    }
    if (changes.length === 0) applyChange()
    else askThenContinue(describeTimeChanges(changes), applyChange, showFormerTimes)
  }

  const timeRows = renderDateAndTimeRows(rowsHostElement, {
    times: listShownTimes(acceptedTimes), canHaveRange, endCanBeEmpty: true
  }, {
    onTimesChanged({ startedAt, endedAt }) {
      // An end that was left alone stays what it was, also one it got by itself.
      const endWasChanged = endedAt !== listShownTimes(acceptedTimes).endedAt
      const changedTimes = { timestamp: startedAt || readCurrentMinute(), until: endWasChanged ? endedAt : acceptedTimes.until }
      timesProblemText = describeTimesProblem(changedTimes)
      showMessage(timesProblemText)
      if (timesProblemText) return
      if (changedTimes.until === undefined) {
        if (isRange()) turnRangeOff(changedTimes)
        else acceptTimes(changedTimes)
      } else changeRange(changedTimes)
    }
  })

  showWhetherEndIsAutomatic()

  // --- Saving

  function describeSymptomProblem(shownSymptom) {
    const problemText = shownSymptom.describeProblem()
    if (problemText) return problemText
    const { timing, from, until } = shownSymptom.readDetail() || {}
    if (timing !== 'time' && timing !== 'range') return null
    const { startedAt, endedAt } = readSpan(acceptedTimes)
    if ([from, until].some((oneTime) => oneTime && (readMinute(oneTime) < readMinute(startedAt) || readMinute(oneTime) > readMinute(endedAt)))) {
      return shownSymptom.detailName + ': this time is outside the time of the entry.'
    }
    return until && readMinute(until) <= readMinute(from) ? shownSymptom.detailName + ': the second time must be later than the first.' : null
  }

  function findProblem() {
    const allTimesAreTimes = [timeRows, ...shownSymptoms].map((onePart) => onePart.confirmTypedTime()).every(Boolean)
    if (questionIsOpen) return null
    if (!allTimesAreTimes) return 'Check the time.'
    return timesProblemText || shownSymptoms.map(describeSymptomProblem).find(Boolean) || null
  }

  entry.details.forEach((oneDetail) => appendSymptom(isRange() ? { ...oneDetail, timing: oneDetail.timing || 'whole' } : oneDetail))
  rerenderAddBlock()
  const hasTextFields = detailTemplates.some((oneTemplate) => oneTemplate.enabledFields?.text?.enabled)
  const secureFields = { find: (checkField) => shownSymptoms.map((oneSymptom) => oneSymptom.textField).filter(Boolean).find(checkField) }
  const cleanupKeyboard = hasTextFields ? renderSecureKeyboardForFields(questionElement, secureFields) : () => {}

  return {
    readEntryFields() {
      const problemText = findProblem()
      if (questionIsOpen) return null
      showMessage(problemText)
      if (problemText) return null
      return {
        timestamp: acceptedTimes.timestamp,
        ...(isRange() ? { until: acceptedTimes.until, autoEndMinutes } : {}),
        details: listDetails().filter(Boolean)
      }
    },
    cleanupTopicEntryForm() {
      cleanupKeyboard()
      for (const oneSymptom of shownSymptoms) oneSymptom.removeSymptom()
      formElement.replaceChildren()
    }
  }
}
