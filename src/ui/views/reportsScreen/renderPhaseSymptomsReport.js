// Symptoms by phase: which symptoms tend to happen in which phase. The same
// statistics as in the cycle overview, with every topic.
//
// Signature: renderPhaseSymptomsReport(parentElement, applicationState)
//   applicationState: { cycle, cyclePhases, listedItems (see listOverviewItems),
//                       temperatureReadings (see listTemperatureReadings), temperatureUnit }

import { createSourceNumbers } from '../../widgets/sourceNumbers/createSourceNumbers.js'
import { renderPhaseStatistics } from '../../widgets/phaseStatistics/renderPhaseStatistics.js'

export function renderPhaseSymptomsReport(parentElement, applicationState) {
  renderPhaseStatistics(parentElement, {
    ...applicationState, titleText: 'What tends to happen when', shownPhaseType: 'menstrual',
    showsTopics: applicationState.listedItems.some((oneItem) => oneItem.sourceType === 'topic')
  }, {
    onPhaseShown() {},
    appendSourceNumber: createSourceNumbers(parentElement)
  })
}
