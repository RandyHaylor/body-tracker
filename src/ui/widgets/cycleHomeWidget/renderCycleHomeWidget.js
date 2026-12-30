// Home-screen ☾ycle widget (one line since 2026-12-29): a rounded panel two
// bubble-columns wide. Moon-as-C wordmark, one button that opens the calendar, and the
// gear. A tap anywhere but on the gear opens the calendar too: the area of the button
// covers the widget (cycleHomeWidget.css). The button says "Day 13/follicular*" and "Next ● in 12 days*". A star:
// estimated. Day and phase go past the longest cycle that counts; with nothing to say it
// is only "Calendar". Until setup is finished there is a "Set up" button instead.
//
// Signature: renderCycleHomeWidget(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cycleStatus } (see estimateMenstrualCycleStatusForDate)
//   eventCallbacks:   { onSetupRequested?(cycle), onSettingsRequested?(cycle),
//                     onCalendarRequested?(cycle) }

import { buildMoonAsLetterCSvgMarkup } from '../cycleWordmark/buildMoonAsLetterCSvgMarkup.js'
import { readAcceptedCycleLengths } from '../../../cycles/readAcceptedCycleLengths.js'
import { readCycleWords } from '../../../cycles/readCycleWords.js'

const CALENDAR_ICON = '<svg class="bt-cycle-home-widget-calendar-icon" viewBox="0 0 16 16" aria-hidden="true">'
  + '<path d="M2.5 3.5h11v10h-11zM2.5 6.5h11M5.25 1.75v3M10.75 1.75v3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'

const TOOTH_COUNT = 8
const TOOTH_CORNERS = [[-0.27, 7.6], [-0.17, 10.4], [0.17, 10.4], [0.27, 7.6]]

function buildGearSvgMarkup() {
  const cornerPoints = Array.from({ length: TOOTH_COUNT }, (unusedValue, toothIndex) => TOOTH_CORNERS.map(([turn, radius]) => {
    const angle = toothIndex * 2 * Math.PI / TOOTH_COUNT + turn
    return (12 + radius * Math.sin(angle)).toFixed(2) + ',' + (12 - radius * Math.cos(angle)).toFixed(2)
  })).flat()
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><polygon points="'
    + cornerPoints.join(' ') + '"/><circle cx="12" cy="12" r="3.3"/></svg>'
}

export function renderCycleHomeWidget(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  const displayedCycle = applicationState && applicationState.cycle
  const cycleStatus = (applicationState && applicationState.cycleStatus) || {}
  const cycleWords = readCycleWords(displayedCycle)

  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    parentElement.appendChild(createdElement)
    return createdElement
  }
  const widgetPanel = appendElement(rootElement, 'div', 'bt-cycle-home-widget')
  const wordmarkElement = appendElement(widgetPanel, 'span', 'bt-cycle-home-widget-wordmark')
  wordmarkElement.setAttribute('aria-label', 'Cycle')
  wordmarkElement.innerHTML = buildMoonAsLetterCSvgMarkup() + '<span>ycle</span>'

  function appendButton(className, buttonText, requestCallbackName) {
    const createdButton = appendElement(widgetPanel, 'button', className, buttonText)
    createdButton.type = 'button'
    createdButton.addEventListener('click', function reportButtonTap() {
      if (eventCallbacks && typeof eventCallbacks[requestCallbackName] === 'function') eventCallbacks[requestCallbackName](displayedCycle)
    })
    return createdButton
  }

  function appendCalendarButton() {
    const { dayOfCycle, dayIsEstimated, phaseType, phaseIsEstimated, daysUntilNextPeriod, isNotHavingPeriods } = cycleStatus
    const dayIsShown = !isNotHavingPeriods && Boolean(dayOfCycle) && dayOfCycle <= readAcceptedCycleLengths(displayedCycle).maximumDays
    const nextIsShown = !isNotHavingPeriods && Boolean(daysUntilNextPeriod)
    const calendarButton = appendButton('bt-cycle-home-widget-button bt-cycle-home-widget-calendar-button', '', 'onCalendarRequested')
    calendarButton.innerHTML = CALENDAR_ICON
    const appendLine = (lineText) => appendElement(calendarButton, 'span', 'bt-cycle-home-widget-calendar-line', lineText)
    const labelParts = []
    if (dayIsShown) {
      const starText = dayIsEstimated || phaseIsEstimated ? '*' : ''
      const phaseWord = phaseType ? cycleWords[phaseType].toLowerCase() : ''
      const dayLine = appendLine('Day ' + dayOfCycle + (phaseWord ? '/' : starText))
      if (phaseWord) appendElement(dayLine, 'i', 'bt-cycle-home-widget-phase-name', phaseWord + starText)
      labelParts.push('Day ' + dayOfCycle + (phaseWord ? ', ' + phaseWord : '') + (starText ? ', estimated' : ''))
    }
    if (nextIsShown) {
      const daysText = daysUntilNextPeriod + (daysUntilNextPeriod === 1 ? ' day' : ' days')
      const nextLine = appendLine('Next ')
      appendElement(nextLine, 'i', 'bt-cycle-home-widget-period-dot')
      nextLine.append(' in ' + daysText + '*')
      labelParts.push((dayIsShown ? 'next ' : 'Next ') + cycleWords.period.toLowerCase() + ' in ' + daysText + ', estimated')
    }
    if (labelParts.length === 0) {
      const onlyText = isNotHavingPeriods ? cycleWords.notHavingPeriods : 'Calendar'
      appendLine(onlyText)
      if (isNotHavingPeriods) labelParts.push(onlyText)
    }
    calendarButton.setAttribute('aria-label', (labelParts.length > 0 ? labelParts.join(', ') + '. ' : '') + 'Open the calendar')
  }

  if (displayedCycle && displayedCycle.setupAnswers) {
    appendCalendarButton()
    const settingsButton = appendButton('bt-cycle-home-widget-settings-button', '', 'onSettingsRequested')
    settingsButton.innerHTML = buildGearSvgMarkup()
    settingsButton.setAttribute('aria-label', 'Cycle settings')
  } else {
    appendButton('bt-cycle-home-widget-button bt-cycle-home-widget-setup-button', 'Set up', 'onSetupRequested')
  }

  return function cleanupCycleHomeWidget() {
    rootElement.replaceChildren()
  }
}
