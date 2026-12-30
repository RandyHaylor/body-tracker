// Home-screen ☾ycle widget: a rounded panel two bubble-columns wide and as high as a
// bubble (user, 2026-12-30). All of it is one button that opens the calendar: the
// moon-as-C wordmark, and a block with "Day 13", "follicular*" and "Next ● in 12 days*".
// A star: estimated. Day and phase go past the longest cycle that counts; with nothing to
// say the block is only "Calendar". Until setup is finished there is a "Set up" button
// instead. The settings are in the menu of the cycle and in App settings.
//
// Signature: renderCycleHomeWidget(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cycleStatus } (see estimateMenstrualCycleStatusForDate)
//   eventCallbacks:   { onSetupRequested?(cycle), onCalendarRequested?(cycle) }

import { buildMoonAsLetterCSvgMarkup } from '../cycleWordmark/buildMoonAsLetterCSvgMarkup.js'
import { readAcceptedCycleLengths } from '../../../cycles/readAcceptedCycleLengths.js'
import { readCycleWords } from '../../../cycles/readCycleWords.js'

const CALENDAR_ICON = '<svg class="bt-cycle-home-widget-calendar-icon" viewBox="0 0 16 16" aria-hidden="true">'
  + '<path d="M2.5 3.5h11v10h-11zM2.5 6.5h11M5.25 1.75v3M10.75 1.75v3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'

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
  const isSetUp = Boolean(displayedCycle && displayedCycle.setupAnswers)
  const widgetPanel = isSetUp ? appendButton(rootElement, 'bt-cycle-home-widget bt-cycle-home-widget--button', '', 'onCalendarRequested') : appendElement(rootElement, 'div', 'bt-cycle-home-widget')
  const wordmarkElement = appendElement(widgetPanel, 'span', 'bt-cycle-home-widget-wordmark')
  wordmarkElement.setAttribute('aria-label', 'Cycle')
  wordmarkElement.innerHTML = buildMoonAsLetterCSvgMarkup() + '<span>ycle</span>'

  function appendButton(parentElement, className, buttonText, requestCallbackName) {
    const createdButton = appendElement(parentElement, 'button', className, buttonText)
    createdButton.type = 'button'
    createdButton.addEventListener('click', function reportButtonTap() {
      if (eventCallbacks && typeof eventCallbacks[requestCallbackName] === 'function') eventCallbacks[requestCallbackName](displayedCycle)
    })
    return createdButton
  }

  function appendDayBlock() {
    const { dayOfCycle, dayIsEstimated, phaseType, phaseIsEstimated, daysUntilNextPeriod, isNotHavingPeriods } = cycleStatus
    const dayIsShown = !isNotHavingPeriods && Boolean(dayOfCycle) && dayOfCycle <= readAcceptedCycleLengths(displayedCycle).maximumDays
    const nextIsShown = !isNotHavingPeriods && Boolean(daysUntilNextPeriod)
    const blockElement = appendElement(widgetPanel, 'span', 'bt-cycle-home-widget-day-block')
    const appendLine = (lineText, lineName) => appendElement(blockElement, 'span', 'bt-cycle-home-widget-line bt-cycle-home-widget-line--' + lineName, lineText)
    const labelParts = []
    if (dayIsShown) {
      const starText = dayIsEstimated || phaseIsEstimated ? '*' : ''
      const phaseWord = phaseType ? cycleWords[phaseType].toLowerCase() : ''
      appendLine('Day ' + dayOfCycle + (phaseWord ? '' : starText), 'day')
      if (phaseWord) appendLine(phaseWord + starText, 'phase')
      labelParts.push('Day ' + dayOfCycle + (phaseWord ? ', ' + phaseWord : '') + (starText ? ', estimated' : ''))
    }
    if (nextIsShown) {
      const daysText = daysUntilNextPeriod + (daysUntilNextPeriod === 1 ? ' day' : ' days')
      const nextLine = appendLine('Next ', 'next')
      appendElement(nextLine, 'i', 'bt-cycle-home-widget-period-dot')
      nextLine.append(' in ' + daysText + '*')
      labelParts.push((dayIsShown ? 'next ' : 'Next ') + cycleWords.period.toLowerCase() + ' in ' + daysText + ', estimated')
    }
    if (labelParts.length === 0) {
      const onlyText = isNotHavingPeriods ? cycleWords.notHavingPeriods : 'Calendar'
      appendLine(onlyText, 'only')
      if (isNotHavingPeriods) labelParts.push(onlyText)
    }
    blockElement.firstChild.insertAdjacentHTML('afterbegin', CALENDAR_ICON)
    widgetPanel.setAttribute('aria-label', (labelParts.length > 0 ? labelParts.join(', ') + '. ' : '') + 'Open the calendar')
  }

  if (isSetUp) appendDayBlock()
  else appendButton(widgetPanel, 'bt-cycle-home-widget-setup-button', 'Set up', 'onSetupRequested')

  return function cleanupCycleHomeWidget() {
    rootElement.replaceChildren()
  }
}
