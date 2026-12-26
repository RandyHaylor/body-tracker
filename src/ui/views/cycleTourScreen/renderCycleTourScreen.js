// Explains how the app shows a cycle, before the setup questions: tips over the
// real calendar with a made-up cycle. Texts and example are in
// src/tutorials/cycleTour.tutorial.json.
//
// Signature: renderCycleTourScreen(rootElement, applicationState, eventCallbacks)
//   eventCallbacks: { onFinished() }
// Returns a cleanup function.

import cycleTour from '../../../tutorials/cycleTour.tutorial.json' with { type: 'json' }
import { estimateMenstrualCycleStatusForDate } from '../../../cycles/estimateMenstrualCycleStatusForDate.js'
import { listCyclePhases } from '../../../cycles/listCyclePhases.js'
import { fillTextWithCycleWordmark } from '../../widgets/cycleWordmark/fillTextWithCycleWordmark.js'
import { renderGuidedTour } from '../../widgets/guidedTour/renderGuidedTour.js'
import { renderCycleCalendarTab } from '../cycleOverviewScreen/renderCycleCalendarTab.js'

export function renderCycleTourScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const { cycle, todayDate } = cycleTour.example
  rootElement.replaceChildren()
  rootElement.classList.add('bt-cycle-tour-shell')

  const titleElement = ownerDocument.createElement('h2')
  titleElement.className = 'bt-cycle-tour-title'
  fillTextWithCycleWordmark(titleElement, 'Example {cycle}')
  rootElement.appendChild(titleElement)
  const calendarHostElement = ownerDocument.createElement('div')
  rootElement.appendChild(calendarHostElement)
  renderCycleCalendarTab(calendarHostElement, {
    cycle,
    cyclePhases: listCyclePhases([], cycle, todayDate),
    cycleStatus: estimateMenstrualCycleStatusForDate([], cycle, todayDate),
    todayDate
  }, { onDayRequested() {} })

  const removeTour = renderGuidedTour(rootElement, cycleTour, eventCallbacks)

  return function cleanupCycleTourScreen() {
    removeTour()
    rootElement.classList.remove('bt-cycle-tour-shell')
    rootElement.replaceChildren()
  }
}
