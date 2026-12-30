// Explains how the app shows a cycle, before the setup questions: tips over the
// real calendar with a made-up cycle. Texts and example are in
// src/tutorials/cycleTour.tutorial.json.
//
// Signature: renderCycleTourScreen(rootElement, applicationState, eventCallbacks)
//   eventCallbacks: { onFinished() }
// Returns a cleanup function.

import cycleTour from '../../../tutorials/cycleTour.tutorial.json' with { type: 'json' }
import { listCyclePhases } from '../../../cycles/listCyclePhases.js'
import { listDatesOfPeriods } from '../../../cycles/listDatesOfPeriods.js'
import { readCycleWords } from '../../../cycles/readCycleWords.js'
import { fillTextWithCycleWordmark } from '../../widgets/cycleWordmark/fillTextWithCycleWordmark.js'
import { renderGuidedTour } from '../../widgets/guidedTour/renderGuidedTour.js'
import { renderCycleLegend } from '../cycleOverviewScreen/renderCycleLegend.js'
import { renderCycleMonth } from '../cycleOverviewScreen/renderCycleMonth.js'

export function renderCycleTourScreen(rootElement, applicationState, eventCallbacks) {
  const ownerDocument = rootElement.ownerDocument
  const { cycle, todayDate } = cycleTour.example
  rootElement.replaceChildren()
  rootElement.classList.add('bt-cycle-tour-shell')

  const titleElement = ownerDocument.createElement('h2')
  titleElement.className = 'bt-cycle-tour-title'
  fillTextWithCycleWordmark(titleElement, 'Example {cycle}')
  rootElement.appendChild(titleElement)
  const calendarElement = ownerDocument.createElement('div')
  calendarElement.className = 'bt-cycle-calendar'
  rootElement.appendChild(calendarElement)
  const shownMonthFirstDate = todayDate.slice(0, 7) + '-01'
  const cyclePhases = listCyclePhases([], cycle, todayDate)
  const cycleWords = readCycleWords(null)
  renderCycleMonth(calendarElement, {
    cycle, cyclePhases, todayDate, shownMonthFirstDate, earliestMonthFirstDate: shownMonthFirstDate, isOnlyMonth: true,
    datesWithEntries: new Set(listDatesOfPeriods(cycle.periods)), spottingDates: new Set(), cycleWords
  }, { onDayTapped() {}, onMonthShown() {} })
  renderCycleLegend(calendarElement, { cycle, cycleWords, hasEstimates: true, hasEstimatedStarts: true, hasOvulation: true })

  const removeTour = renderGuidedTour(rootElement, cycleTour, eventCallbacks)

  return function cleanupCycleTourScreen() {
    removeTour()
    rootElement.classList.remove('bt-cycle-tour-shell')
    rootElement.replaceChildren()
  }
}
