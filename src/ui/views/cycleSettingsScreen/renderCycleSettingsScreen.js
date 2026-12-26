// Cycle settings, behind the gear (locked design, 2026-12-03). Every change is
// saved at once. "Enter cycle info" runs the setup wizard again.
//
// Signature: renderCycleSettingsScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, todayDate, addableTopics?, scrollPosition? }
//   eventCallbacks:   { onCycleChangeRequested(changedCycleFields, scrollPosition),
//                       onEnterCycleInfoRequested(), onBackRequested() }

import CYCLE_ITEM_DEFINITIONS from '../../../policy/cycleItems.json' with { type: 'json' }
import setupQuestionsJsonContents from '../../../policy/menstrualCycleSetup.questions.json' with { type: 'json' }
import { detectUsualLengths } from '../../../cycles/detectUsualLengths.js'
import { listFinishedCycles } from '../../../cycles/listFinishedCycles.js'
import { markPeriodAsOutlier } from '../../../cycles/markPeriodAsOutlier.js'
import { readAcceptedCycleLengths } from '../../../cycles/readAcceptedCycleLengths.js'
import { readPredictAheadDays } from '../../../cycles/readPredictAheadDays.js'
import { loadMenstrualCyclePolicyRuleValuesById } from '../../../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { formatCalendarDateRange } from '../../formatting/formatCalendarDateRange.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'
import { createSourceNumbers } from '../../widgets/sourceNumbers/createSourceNumbers.js'

const TIMING_CHOICES = setupQuestionsJsonContents.questions.find((oneQuestion) => oneQuestion.kind === 'timingChoice').choices
const NOT_ANSWERED_TEXT = 'Not sure'

function formatDayCount(dayCount) {
  return dayCount ? dayCount + (dayCount === 1 ? ' day' : ' days') : NOT_ANSWERED_TEXT
}

function describeCycleInfo(setupAnswers, periods) {
  const lastPeriod = periods[periods.length - 1]
  const { usualCycleLengthDays, usualPeriodLengthDays, shortestCycleDays, longestCycleDays } = setupAnswers
  return [
    ['Last period', lastPeriod ? formatShortCalendarDate(lastPeriod.startDate) : NOT_ANSWERED_TEXT],
    ['Usual cycle', formatDayCount(usualCycleLengthDays)],
    ['Usual period', formatDayCount(usualPeriodLengthDays)],
    ['Shortest to longest', shortestCycleDays && shortestCycleDays !== longestCycleDays
      ? shortestCycleDays + '–' + longestCycleDays + ' days'
      : formatDayCount(shortestCycleDays)]
  ]
}

export function renderCycleSettingsScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  const { cycle } = applicationState
  const setupAnswers = cycle.setupAnswers || {}

  rootElement.replaceChildren()
  rootElement.classList.add('bt-cycle-settings-shell')

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    if (tagName === 'button') createdElement.type = 'button'
    parentElement.appendChild(createdElement)
    return createdElement
  }

  function appendCard(cardTitle) {
    const cardElement = appendElement(contentElement, 'section', 'bt-cycle-settings-card')
    appendElement(cardElement, 'h3', 'bt-cycle-settings-card-title', cardTitle)
    return cardElement
  }

  function appendSwitchRow(parentElement, switchLabel, isOn, isDisabled, handleSwitch) {
    const switchRow = appendElement(parentElement, 'div', 'bt-cycle-settings-row')
    const labelElement = appendElement(switchRow, 'span', '', switchLabel)
    const switchButton = appendElement(switchRow, 'button', 'bt-cycle-settings-switch')
    switchButton.setAttribute('role', 'switch')
    switchButton.setAttribute('aria-label', switchLabel)
    switchButton.setAttribute('aria-checked', String(isOn))
    switchButton.disabled = isDisabled
    switchButton.addEventListener('click', () => handleSwitch(!isOn))
    return labelElement
  }

  appendElement(rootElement, 'h2', 'bt-cycle-settings-title', 'Cycle settings')
  const contentElement = appendElement(rootElement, 'div', 'bt-cycle-settings-content')
  const appendSourceNumber = createSourceNumbers(rootElement)

  // Saving redraws the screen; the scroll position is handed back to keep it.
  function requestChange(changedCycleFields) {
    eventCallbacks.onCycleChangeRequested(changedCycleFields, contentElement.scrollTop)
  }

  const infoCard = appendCard('Cycle info')
  const infoList = appendElement(infoCard, 'div', 'bt-cycle-settings-info')
  for (const [infoLabel, infoText] of describeCycleInfo(setupAnswers, cycle.periods || [])) {
    const infoRow = appendElement(infoList, 'div', 'bt-cycle-settings-row')
    appendElement(infoRow, 'span', '', infoLabel)
    appendElement(infoRow, 'span', 'bt-cycle-settings-row-value', infoText)
  }
  appendElement(infoCard, 'button', 'bt-cycle-settings-enter-info-button', 'Enter cycle info')
    .addEventListener('click', () => eventCallbacks.onEnterCycleInfoRequested())

  const predictionCard = appendCard('Predictions')
  appendSwitchRow(predictionCard, 'Show predictions', cycle.predictionsAreShown !== false, false, function changeShown(predictionsAreShown) {
    requestChange({ predictionsAreShown })
  })
  appendSourceNumber(appendSwitchRow(
    predictionCard, 'Show ovulation day estimate', cycle.ovulationEstimateIsShown !== false, cycle.predictionsAreShown === false,
    function changeOvulationShown(ovulationEstimateIsShown) { requestChange({ ovulationEstimateIsShown }) }
  ), 'likelyOvulation')
  for (const oneChoice of TIMING_CHOICES) {
    const isChosen = cycle.timingMode === oneChoice.timingMode
    const choiceButton = appendElement(predictionCard, 'button', 'bt-cycle-setup-choice-button', oneChoice.label)
    choiceButton.setAttribute('aria-pressed', String(isChosen))
    choiceButton.disabled = oneChoice.timingMode !== 'logsOnly' && !setupAnswers.usualCycleLengthDays
    choiceButton.addEventListener('click', () => requestChange({ timingMode: oneChoice.timingMode }))
    if (isChosen) appendElement(predictionCard, 'p', 'bt-cycle-settings-note', oneChoice.help)
  }
  if (!setupAnswers.usualCycleLengthDays) {
    appendElement(predictionCard, 'p', 'bt-cycle-settings-note', 'Enter your usual cycle length to use the other choices.')
  }

  appendElement(predictionCard, 'span', 'bt-cycle-settings-ahead-label', 'Days to predict past your last known period')
  const aheadRow = appendElement(predictionCard, 'div', 'bt-cycle-settings-ahead-row')
  for (const oneDayCount of loadMenstrualCyclePolicyRuleValuesById('menstrual.prediction.daysAhead').choices) {
    const aheadButton = appendElement(aheadRow, 'button', 'bt-cycle-setup-choice-button', String(oneDayCount))
    aheadButton.setAttribute('aria-label', oneDayCount + ' days')
    aheadButton.setAttribute('aria-pressed', String(readPredictAheadDays(cycle) === oneDayCount))
    aheadButton.disabled = cycle.predictionsAreShown === false
    aheadButton.addEventListener('click', () => requestChange({ predictAheadDays: oneDayCount }))
  }

  // Shows what the known periods say, and changes nothing until the user says Yes.
  const detectionElement = ownerDocument.createElement('div')
  detectionElement.setAttribute('role', 'status')
  detectionElement.className = 'bt-cycle-settings-detection'
  function showDetectedLengths() {
    detectionElement.replaceChildren()
    const detectedLengths = detectUsualLengths(cycle, applicationState.todayDate)
    if (!detectedLengths) {
      appendElement(detectionElement, 'p', 'bt-cycle-settings-note', 'Not enough cycles are known yet to calculate from.')
      return
    }
    const { usualCycleLengthDays, usualPeriodLengthDays, countedCycles } = detectedLengths
    const changedAnswers = { usualCycleLengthDays, ...(usualPeriodLengthDays ? { usualPeriodLengthDays } : {}) }
    appendElement(detectionElement, 'p', 'bt-cycle-settings-detection-title', 'We’ve detected this:')
    appendElement(detectionElement, 'p', 'bt-cycle-settings-note', 'Cycle length ' + usualCycleLengthDays + ' days, from ' + countedCycles + ' cycles'
      + (usualPeriodLengthDays ? ' · Period length ' + formatDayCount(usualPeriodLengthDays) : ''))
    if (Object.entries(changedAnswers).every(([fieldName, dayCount]) => setupAnswers[fieldName] === dayCount)) {
      appendElement(detectionElement, 'p', 'bt-cycle-settings-note', 'Your numbers already match.')
      return
    }
    appendElement(detectionElement, 'p', '', 'Do you want to apply?')
    const answerRow = appendElement(detectionElement, 'div', 'bt-period-question-wizard-button-row')
    appendElement(answerRow, 'button', 'bt-cycle-setup-not-sure-button', 'No').addEventListener('click', () => detectionElement.replaceChildren())
    appendElement(answerRow, 'button', 'bt-cycle-setup-forward-button', 'Yes')
      .addEventListener('click', () => requestChange({ setupAnswers: { ...setupAnswers, ...changedAnswers } }))
  }
  appendElement(predictionCard, 'button', 'bt-cycle-setup-not-sure-button', 'Calculate now').addEventListener('click', showDetectedLengths)
  predictionCard.appendChild(detectionElement)

  const limitsCard = appendCard('What counts as a cycle')
  const acceptedLengths = readAcceptedCycleLengths(cycle)
  const { smallestChoiceDays, largestChoiceDays } = loadMenstrualCyclePolicyRuleValuesById('menstrual.cycle.acceptedLengthDays')
  function appendLimitStepper(stepperLabel, currentDays, buildLengths) {
    const stepperRow = appendElement(limitsCard, 'div', 'bt-cycle-settings-row')
    appendElement(stepperRow, 'span', '', stepperLabel)
    const controlsElement = appendElement(stepperRow, 'span', 'bt-cycle-settings-limit-controls')
    function appendStepButton(stepText, stepDays, stepName) {
      const stepButton = appendElement(controlsElement, 'button', 'bt-cycle-setup-stepper-button', stepText)
      stepButton.setAttribute('aria-label', stepperLabel + ', ' + stepName + ' 1')
      stepButton.disabled = currentDays + stepDays < smallestChoiceDays || currentDays + stepDays > largestChoiceDays
      stepButton.addEventListener('click', () => requestChange({ acceptedCycleLengths: buildLengths(currentDays + stepDays) }))
    }
    appendStepButton('−', -1, 'subtract')
    appendElement(controlsElement, 'span', 'bt-cycle-setup-stepper-value', String(currentDays))
    appendStepButton('+', 1, 'add')
  }
  // Moving one past the other takes the other along.
  appendLimitStepper('Shortest', acceptedLengths.minimumDays, (minimumDays) => (
    { minimumDays, maximumDays: Math.max(acceptedLengths.maximumDays, minimumDays) }
  ))
  appendLimitStepper('Longest', acceptedLengths.maximumDays, (maximumDays) => (
    { minimumDays: Math.min(acceptedLengths.minimumDays, maximumDays), maximumDays }
  ))
  appendSourceNumber(appendElement(limitsCard, 'p', 'bt-cycle-settings-note',
    'Days from one period to the next. Flow within these limits is added as a period; outside them the app asks. Cycles outside them do not count in averages.'),
  'cycleLimits')

  const cyclesLeftOut = listFinishedCycles(cycle.periods || [], cycle).filter((oneCycle) => oneCycle.isLeftOut)
  if (cyclesLeftOut.length > 0) {
    const leftOutCard = appendCard('Left out of averages')
    for (const oneCycle of cyclesLeftOut) {
      const datesText = formatCalendarDateRange(oneCycle.startDate, oneCycle.endDate)
      const leftOutRow = appendElement(leftOutCard, 'div', 'bt-cycle-settings-row')
      appendElement(leftOutRow, 'span', '', datesText)
      const countAgainButton = appendElement(leftOutRow, 'button', 'bt-cycle-overview-text-button', '✕')
      countAgainButton.setAttribute('aria-label', 'Count ' + datesText + ' again')
      countAgainButton.addEventListener('click', () => requestChange({ periods: markPeriodAsOutlier(cycle.periods, oneCycle.nextStartDate, false) }))
    }
  }

  const itemsCard = appendCard('Items on New symptoms')
  const savedItems = cycle.entryScreenItems || []
  const addableTopics = applicationState.addableTopics || []
  // Every item the app knows, in the saved order, then the ones never saved.
  const itemSettings = savedItems.filter((oneSetting) => CYCLE_ITEM_DEFINITIONS[oneSetting.item]).concat(
    Object.keys(CYCLE_ITEM_DEFINITIONS)
      .filter((itemName) => !savedItems.some((oneSetting) => oneSetting.item === itemName))
      .map((itemName) => ({ item: itemName, shown: false }))
  )
  const shownItemCount = savedItems.filter((oneSetting) => oneSetting.shown).length
  for (const oneSetting of itemSettings) {
    const isLastShownItem = oneSetting.shown && shownItemCount === 1
    appendSwitchRow(itemsCard, CYCLE_ITEM_DEFINITIONS[oneSetting.item].label, oneSetting.shown, isLastShownItem, function changeItemShown(shown) {
      requestChange({
        entryScreenItems: savedItems.includes(oneSetting)
          ? savedItems.map((otherSetting) => (otherSetting === oneSetting ? { ...otherSetting, shown } : otherSetting))
          : savedItems.concat([{ item: oneSetting.item, shown }])
      })
    })
  }
  const addedTopicSettings = savedItems.filter((oneSetting) => oneSetting.item === 'topic')
  for (const oneSetting of addedTopicSettings) {
    const addedTopic = addableTopics.find((oneTopic) => oneTopic.topicId === oneSetting.topicId)
    if (!addedTopic) continue
    const topicRow = appendElement(itemsCard, 'div', 'bt-cycle-settings-row')
    appendElement(topicRow, 'span', '', addedTopic.topicName + ' · your topic')
    const removeButton = appendElement(topicRow, 'button', 'bt-cycle-overview-text-button', '✕')
    removeButton.setAttribute('aria-label', 'Remove ' + addedTopic.topicName)
    removeButton.addEventListener('click', () => requestChange({ entryScreenItems: savedItems.filter((otherSetting) => otherSetting !== oneSetting) }))
  }
  const topicsToAdd = addableTopics.filter((oneTopic) => !addedTopicSettings.some((oneSetting) => oneSetting.topicId === oneTopic.topicId))
  if (topicsToAdd.length > 0) {
    const topicListElement = ownerDocument.createElement('div')
    topicListElement.className = 'bt-cycle-settings-topic-list'
    appendElement(itemsCard, 'button', 'bt-cycle-overview-text-button', '+ Add one of your topics').addEventListener('click', function toggleTopicList() {
      if (topicListElement.childElementCount > 0) {
        topicListElement.replaceChildren()
        return
      }
      for (const oneTopic of topicsToAdd) {
        appendElement(topicListElement, 'button', 'bt-cycle-symptom-entry-small-button', oneTopic.topicName)
          .addEventListener('click', () => requestChange({ entryScreenItems: savedItems.concat([{ item: 'topic', topicId: oneTopic.topicId, shown: true }]) }))
      }
    })
    itemsCard.appendChild(topicListElement)
  }

  const actionBar = appendElement(rootElement, 'div', 'bt-cycle-settings-action-bar bt-fixed-bottom-action-bar')
  appendElement(actionBar, 'button', 'bt-themed-back-button', 'Back')
    .addEventListener('click', () => eventCallbacks.onBackRequested())

  contentElement.scrollTop = applicationState.scrollPosition || 0

  return function cleanupCycleSettingsScreen() {
    rootElement.classList.remove('bt-cycle-settings-shell')
    rootElement.replaceChildren()
  }
}
