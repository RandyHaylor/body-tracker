// Home-screen ☾ycle widget (locked design, 2026-12-03; its first line
// 2026-12-27): a rounded panel two bubble-columns wide, no taller than a bubble.
//   Line 1: moon-as-C wordmark, then one button that opens the calendar:
//           "Day 13/luteal*" and "Next ● in 12 days*". A star: estimated. Day
//           and phase go past the longest cycle that counts. The button goes
//           when nothing is left to say, or when not having periods.
//   Line 2: ⚙ Settings · Overview · New symptoms (primary).
// Until setup is finished there is only a "Set up" button and no status.
//
// Signature: renderCycleHomeWidget(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cycleStatus } (see estimateMenstrualCycleStatusForDate)
//   eventCallbacks:   { onNewSymptomsRequested?(cycle), onSetupRequested?(cycle),
//                     onSettingsRequested?(cycle), onOverviewRequested?(cycle),
//                     onCalendarRequested?(cycle) }

import { buildMoonAsLetterCSvgMarkup } from '../cycleWordmark/buildMoonAsLetterCSvgMarkup.js'
import { readAcceptedCycleLengths } from '../../../cycles/readAcceptedCycleLengths.js'

const CALENDAR_ICON = '<svg class="bt-cycle-home-widget-calendar-icon" viewBox="0 0 16 16" aria-hidden="true">'
  + '<path d="M2.5 3.5h11v10h-11zM2.5 6.5h11M5.25 1.75v3M10.75 1.75v3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'

export function renderCycleHomeWidget(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument || globalThis.document
  rootElement.replaceChildren()
  const displayedCycle = applicationState && applicationState.cycle
  const cycleStatus = (applicationState && applicationState.cycleStatus) || {}

  const widgetPanel = ownerDocument.createElement('div')
  widgetPanel.className = 'bt-cycle-home-widget'
  rootElement.appendChild(widgetPanel)

  const statusLine = ownerDocument.createElement('div')
  statusLine.className = 'bt-cycle-home-widget-status-line'
  widgetPanel.appendChild(statusLine)

  const wordmarkElement = ownerDocument.createElement('span')
  wordmarkElement.className = 'bt-cycle-home-widget-wordmark'
  wordmarkElement.setAttribute('aria-label', 'Cycle')
  wordmarkElement.innerHTML = buildMoonAsLetterCSvgMarkup() + '<span>ycle</span>'
  statusLine.appendChild(wordmarkElement)

  function appendButton(parentElement, modifierClassName, buttonText, requestCallbackName) {
    const createdButton = ownerDocument.createElement('button')
    createdButton.type = 'button'
    createdButton.className = 'bt-cycle-home-widget-button ' + modifierClassName
    createdButton.textContent = buttonText
    createdButton.addEventListener('click', function reportButtonTap() {
      if (requestCallbackName && eventCallbacks && typeof eventCallbacks[requestCallbackName] === 'function') {
        eventCallbacks[requestCallbackName](displayedCycle)
      }
    })
    parentElement.appendChild(createdButton)
    return createdButton
  }
  function appendElement(parentElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    parentElement.appendChild(createdElement)
    return createdElement
  }

  function appendCalendarButton() {
    const { dayOfCycle, dayIsEstimated, phaseType, phaseIsEstimated, daysUntilNextPeriod, isNotHavingPeriods } = cycleStatus
    const dayIsShown = Boolean(dayOfCycle) && dayOfCycle <= readAcceptedCycleLengths(displayedCycle).maximumDays
    if (isNotHavingPeriods || (!dayIsShown && !daysUntilNextPeriod)) return

    const calendarButton = appendButton(statusLine, 'bt-cycle-home-widget-calendar-button', '', 'onCalendarRequested')
    calendarButton.innerHTML = CALENDAR_ICON
    const labelParts = []
    if (dayIsShown) {
      const starText = dayIsEstimated || phaseIsEstimated ? '*' : ''
      const dayLine = appendElement(calendarButton, 'span', 'bt-cycle-home-widget-calendar-line', 'Day ' + dayOfCycle + (phaseType ? '/' : starText))
      if (phaseType) appendElement(dayLine, 'i', 'bt-cycle-home-widget-phase-name', phaseType + starText)
      labelParts.push('Day ' + dayOfCycle + (phaseType ? ', ' + phaseType + ' phase' : '') + (starText ? ', estimated' : ''))
    }
    if (daysUntilNextPeriod) {
      const daysText = daysUntilNextPeriod + (daysUntilNextPeriod === 1 ? ' day' : ' days')
      const nextLine = appendElement(calendarButton, 'span', 'bt-cycle-home-widget-calendar-line', 'Next ')
      appendElement(nextLine, 'i', 'bt-cycle-home-widget-period-dot')
      nextLine.append(' in ' + daysText + '*')
      labelParts.push((dayIsShown ? 'next' : 'Next') + ' period in ' + daysText + ', estimated')
    }
    calendarButton.setAttribute('aria-label', labelParts.join(', ') + '. Open the calendar')
  }

  const buttonLine = ownerDocument.createElement('div')
  buttonLine.className = 'bt-cycle-home-widget-button-line'
  widgetPanel.appendChild(buttonLine)

  const setupIsFinished = Boolean(displayedCycle && displayedCycle.setupAnswers)
  if (!setupIsFinished) {
    appendButton(buttonLine, 'bt-cycle-home-widget-setup-button', 'Set up', 'onSetupRequested')
  } else {
    appendCalendarButton()
    appendButton(buttonLine, 'bt-cycle-home-widget-settings-button', '⚙', 'onSettingsRequested')
      .setAttribute('aria-label', 'Cycle settings')
    appendButton(buttonLine, 'bt-cycle-home-widget-overview-button', 'Overview', 'onOverviewRequested')
    appendButton(buttonLine, 'bt-cycle-home-widget-new-symptoms-button', 'New symptoms', 'onNewSymptomsRequested')
  }

  return function cleanupCycleHomeWidget() {
    rootElement.replaceChildren()
  }
}
