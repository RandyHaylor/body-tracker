// Home-screen ☾ycle widget (locked design, 2026-12-03): a rounded panel two
// bubble-columns wide, no taller than a bubble.
//   Line 1: moon-as-C wordmark, then Day N · phase (both striped when estimated)
//           · the expected next period range.
//   Line 2: ⚙ Settings · Overview · New symptoms (primary).
// Until setup is finished there is only a "Set up" button and no status.
//
// Signature: renderCycleHomeWidget(rootElement, applicationState, eventCallbacks)
//   applicationState: { cycle, cycleStatus } (see estimateMenstrualCycleStatusForDate)
//   eventCallbacks:   { onNewSymptomsRequested?(cycle), onSetupRequested?(cycle),
//                     onSettingsRequested?(cycle), onOverviewRequested?(cycle) }

import { formatCalendarDateRange } from '../../formatting/formatCalendarDateRange.js'

const MOON_AS_LETTER_C_SVG_MARKUP =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3.6A9 9 0 1 0 17 20.4 7.4 7.4 0 1 1 17 3.6Z" fill="currentColor"/></svg>'
const PHASE_DISPLAY_NAMES = { menstrual: 'Menstrual', follicular: 'Follicular', luteal: 'Luteal' }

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
  wordmarkElement.innerHTML = MOON_AS_LETTER_C_SVG_MARKUP + '<span>ycle</span>'
  statusLine.appendChild(wordmarkElement)

  const chipGroup = ownerDocument.createElement('span')
  chipGroup.className = 'bt-cycle-home-widget-chips'
  statusLine.appendChild(chipGroup)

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
  function appendChip(modifierClassNames, chipText) {
    const createdChip = ownerDocument.createElement('span')
    createdChip.className = 'bt-cycle-home-widget-chip ' + modifierClassNames
    createdChip.textContent = chipText
    chipGroup.appendChild(createdChip)
  }

  const buttonLine = ownerDocument.createElement('div')
  buttonLine.className = 'bt-cycle-home-widget-button-line'
  widgetPanel.appendChild(buttonLine)

  const setupIsFinished = Boolean(displayedCycle && displayedCycle.setupAnswers)
  if (!setupIsFinished) {
    appendButton(buttonLine, 'bt-cycle-home-widget-setup-button', 'Set up', 'onSetupRequested')
  } else {
    if (cycleStatus.isNotHavingPeriods) appendChip('bt-cycle-home-widget-next-chip', 'Not having periods')
    if (cycleStatus.dayOfCycle) {
      appendChip(
        'bt-cycle-home-widget-day-chip' + (cycleStatus.dayIsEstimated ? ' bt-cycle-home-widget-day-chip--estimated' : ''),
        'Day ' + cycleStatus.dayOfCycle
      )
    }
    if (cycleStatus.phaseType) {
      appendChip(
        'bt-cycle-home-widget-phase-chip bt-cycle-home-widget-phase-chip--' + cycleStatus.phaseType
          + (cycleStatus.phaseIsEstimated ? ' bt-cycle-home-widget-phase-chip--estimated' : ''),
        PHASE_DISPLAY_NAMES[cycleStatus.phaseType] || cycleStatus.phaseType
      )
    }
    if (cycleStatus.nextPeriodEarliestDate) {
      appendChip(
        'bt-cycle-home-widget-next-chip',
        'Next ' + formatCalendarDateRange(cycleStatus.nextPeriodEarliestDate, cycleStatus.nextPeriodLatestDate)
      )
    }
    appendButton(buttonLine, 'bt-cycle-home-widget-settings-button', '⚙', 'onSettingsRequested')
      .setAttribute('aria-label', 'Cycle settings')
    appendButton(buttonLine, 'bt-cycle-home-widget-overview-button', 'Overview', 'onOverviewRequested')
    appendButton(buttonLine, 'bt-cycle-home-widget-new-symptoms-button', 'New symptoms', 'onNewSymptomsRequested')
  }

  return function cleanupCycleHomeWidget() {
    rootElement.replaceChildren()
  }
}
