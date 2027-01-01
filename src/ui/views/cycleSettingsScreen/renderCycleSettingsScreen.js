// Cycle settings, one of the views of the cycle, also behind a link in App settings. Every
// change is saved at once. "Enter cycle info" runs the setup wizard again.
//
// Signature: renderCycleSettingsScreen(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cycleStatus (see estimateMenstrualCycleStatusForDate),
//                       todayDate, scrollPosition?, menuWasJustClosed? }
//   eventCallbacks:   { onCycleChangeRequested(changedCycleFields, scrollPosition): shows the
//                       screen anew, onWordSwapsChanged(wordSwaps): does not,
//                       onEnterCycleInfoRequested(), onViewPicked(viewName), onBackRequested(),
//                       onAppMenuRequested(scrollPosition) }

import setupQuestionsJsonContents from '../../../policy/menstrualCycleSetup.questions.json' with { type: 'json' }
import { detectUsualLengths } from '../../../cycles/detectUsualLengths.js'
import { listFinishedCycles } from '../../../cycles/listFinishedCycles.js'
import { markPeriodAsOutlier } from '../../../cycles/markPeriodAsOutlier.js'
import { readAcceptedCycleLengths } from '../../../cycles/readAcceptedCycleLengths.js'
import { readMinimumCyclesWithSymptom } from '../../../cycles/readMinimumCyclesWithSymptom.js'
import { readCycleWords } from '../../../cycles/readCycleWords.js'
import { readPredictAheadDays } from '../../../cycles/readPredictAheadDays.js'
import { showCycleColors } from '../../../cycles/showCycleColors.js'
import { loadMenstrualCyclePolicyRuleValuesById } from '../../../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { formatCalendarDateRange } from '../../formatting/formatCalendarDateRange.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'
import { fillTextWithCycleWordmark } from '../../widgets/cycleWordmark/fillTextWithCycleWordmark.js'
import { renderSecureKeyboardForFields } from '../../../secureInput/renderSecureKeyboardForFields.js'
import { createSourceNumbers } from '../../widgets/sourceNumbers/createSourceNumbers.js'
import { renderCycleNavigation } from '../cycleOverviewScreen/renderCycleNavigation.js'
import { renderCycleColorsCard } from './renderCycleColorsCard.js'
import { renderWordSwapsCard } from './renderWordSwapsCard.js'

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
  showCycleColors(rootElement, cycle)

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

  fillTextWithCycleWordmark(appendElement(rootElement, 'h2', 'bt-cycle-settings-title'), '{cycle} settings')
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

  const openingCard = appendCard('When you log in')
  const opensOnCalendarNow = cycle.opensOnCalendar !== false
  appendSwitchRow(openingCard, 'Go to cycle calendar when app opens', opensOnCalendarNow, false, (opensOnCalendar) => requestChange({ opensOnCalendar }))
  appendElement(openingCard, 'p', 'bt-cycle-settings-note', opensOnCalendarNow
    ? 'Tap Home on the calendar for the app’s main home screen.' : 'The app opens on its main home screen.')

  renderCycleColorsCard(appendCard('Colors'), cycle, { onColorsChanged: (pickedColors) => requestChange({ pickedColors }) })
  const wordSwapsCard = renderWordSwapsCard(appendCard('Word swaps'), cycle, {
    onWordSwapsChanged(wordSwaps) {
      navigation.showToday(readCycleWords({ wordSwaps }))
      eventCallbacks.onWordSwapsChanged(wordSwaps)
    }
  })
  const cleanupKeyboard = renderSecureKeyboardForFields(rootElement, wordSwapsCard.secureFields)

  const predictionCard = appendCard('Estimates')
  appendSwitchRow(predictionCard, 'Show estimated periods', cycle.predictionsAreShown !== false, false, function changeShown(predictionsAreShown) {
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

  appendElement(predictionCard, 'span', 'bt-cycle-settings-ahead-label', 'Days to estimate past your last known period')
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
    'Days from one period to the next. A cycle outside these limits does not count in averages, and no other phases are shown in it.'),
  'cycleLimits')

  const minimumCycles = readMinimumCyclesWithSymptom(cycle)
  const patternCard = appendCard('Symptoms listed for each phase')
  appendElement(patternCard, 'span', 'bt-cycle-settings-ahead-label', 'List a symptom after it was in that phase in this many cycles')
  const cycleCountRow = appendElement(patternCard, 'div', 'bt-cycle-settings-ahead-row')
  for (const oneCycleCount of loadMenstrualCyclePolicyRuleValuesById('menstrual.phaseSummary.minimumCyclesWithSymptom').choices) {
    const countButton = appendElement(cycleCountRow, 'button', 'bt-cycle-setup-choice-button', String(oneCycleCount))
    countButton.setAttribute('aria-label', oneCycleCount + (oneCycleCount === 1 ? ' cycle' : ' cycles'))
    countButton.setAttribute('aria-pressed', String(minimumCycles === oneCycleCount))
    countButton.addEventListener('click', () => requestChange({ minimumCyclesWithSymptom: oneCycleCount }))
  }
  appendElement(patternCard, 'p', 'bt-cycle-settings-note', minimumCycles === 1
    ? 'Overview and Reports list everything you logged in a phase, even if it was only in one finished cycle.'
    : 'Overview and Reports list a symptom or topic for a phase once you logged it there in at least ' + minimumCycles + ' finished cycles. Before that, only its average shows, if it has one.')

  const averagedCycles = listFinishedCycles(cycle.periods || [], cycle).filter((oneCycle) => oneCycle.countsInAverage || oneCycle.isLeftOut)
  if (averagedCycles.length > 0) {
    const averagesCard = appendCard('Cycles that count in averages')
    for (const { startDate, endDate, nextStartDate, lengthDays, isLeftOut } of averagedCycles.reverse()) {
      appendSwitchRow(averagesCard, formatCalendarDateRange(startDate, endDate) + ' · ' + formatDayCount(lengthDays), !isLeftOut, false, function changeCounted(isCounted) {
        requestChange({ periods: markPeriodAsOutlier(cycle.periods, nextStartDate, !isCounted) })
      })
    }
    appendElement(averagesCard, 'p', 'bt-cycle-settings-note', 'Turn one off if it was unusual, such as when you were sick.')
  }

  const footerElement = appendElement(rootElement, 'div', 'bt-cycle-overview-footer bt-fixed-bottom-action-bar')
  const navigation = renderCycleNavigation(footerElement, {
    cycleStatus: applicationState.cycleStatus, todayDate: applicationState.todayDate, cycleWords: readCycleWords(cycle), shownViewName: 'Settings', leaveText: 'Back',
    menuWasJustClosed: applicationState.menuWasJustClosed
  }, {
    onViewPicked(viewName) {
      wordSwapsCard.saveTypedWords()
      eventCallbacks.onViewPicked(viewName)
    },
    onBackRequested() {
      wordSwapsCard.saveTypedWords()
      eventCallbacks.onBackRequested()
    },
    onAppMenuRequested() {
      wordSwapsCard.saveTypedWords()
      eventCallbacks.onAppMenuRequested(contentElement.scrollTop)
    }
  })

  contentElement.scrollTop = applicationState.scrollPosition || 0

  return function cleanupCycleSettingsScreen() {
    navigation.cleanupNavigation()
    cleanupKeyboard()
    wordSwapsCard.cleanupWordSwaps()
    showCycleColors(rootElement, null)
    rootElement.classList.remove('bt-cycle-settings-shell')
    rootElement.replaceChildren()
  }
}
