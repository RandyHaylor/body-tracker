// Reports, Stats: averages and ranges of the cycle's lengths. The estimated phases show
// only after a tap: at first there is only what the person entered (user, 2026-12-29).
//
// Signature: renderCycleLengthsReport(parentElement, applicationState)
//   applicationState: { cycle, cyclePhases, todayDate, cycleWords }

import { summarizeCycleLengths } from '../../../cycles/summarizeCycleLengths.js'
import { loadMenstrualCyclePolicyRuleValuesById } from '../../../policy/loadMenstrualCyclePolicyRuleValuesById.js'
import { createSourceNumbers } from '../../widgets/sourceNumbers/createSourceNumbers.js'

const describeRange = ({ shortestDays, longestDays }) => (shortestDays === longestDays
  ? 'always ' + shortestDays
  : 'range ' + shortestDays + '–' + longestDays)

export function renderCycleLengthsReport(parentElement, applicationState) {
  const ownerDocument = parentElement.ownerDocument
  const { cycle, cyclePhases, todayDate, cycleWords } = applicationState
  const { cycleLength, periodLength, follicularLength } = summarizeCycleLengths(cycle, cyclePhases, todayDate)

  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    containerElement.appendChild(createdElement)
    return createdElement
  }
  function appendStatRow(statName, statText, detailText) {
    const statRow = appendElement(statsCard, 'div', 'bt-cycle-reports-row')
    appendElement(statRow, 'span', 'bt-cycle-overview-item-title', statName)
    appendElement(statRow, 'span', 'bt-cycle-reports-count', statText)
    return appendElement(statRow, 'span', 'bt-cycle-reports-days', detailText)
  }

  const statsCard = appendElement(parentElement, 'div', 'bt-cycle-overview-card')
  const appendSourceNumber = createSourceNumbers(statsCard)
  appendElement(statsCard, 'h3', 'bt-cycle-overview-day-title', 'Cycle lengths')
  if (!cycleLength && !periodLength) {
    appendElement(statsCard, 'p', 'bt-cycle-overview-note', 'Your lengths show here once a cycle or a period is known from start to end.')
    return
  }
  if (cycleLength) {
    appendStatRow('Cycle length', 'avg ' + cycleLength.averageDays + ' days',
      describeRange(cycleLength) + ' · ' + cycleLength.count + (cycleLength.count === 1 ? ' cycle' : ' cycles'))
  }
  if (periodLength) {
    appendStatRow(cycleWords.period + ' length', 'avg ' + periodLength.averageDays + (periodLength.averageDays === 1 ? ' day' : ' days'),
      describeRange(periodLength) + ' · ' + periodLength.count + ' counted')
  }
  if (follicularLength) {
    const estimatesButton = appendElement(statsCard, 'button', 'bt-cycle-overview-text-button', 'Show estimated phase lengths')
    estimatesButton.type = 'button'
    estimatesButton.addEventListener('click', function showEstimatedLengths() {
      const follicularDetail = appendStatRow(cycleWords.follicular + ' length', 'avg ' + follicularLength.averageDays + ' days', describeRange(follicularLength) + ' · *estimated')
      appendSourceNumber(follicularDetail, 'phases')
      const lutealDetail = appendStatRow(cycleWords.luteal + ' length', loadMenstrualCyclePolicyRuleValuesById('menstrual.luteal.estimatedLengthDays').days + ' days',
        '*estimated · the usual length, not measured from your data')
      appendSourceNumber(lutealDetail, 'phases')
      estimatesButton.replaceWith(follicularDetail.parentElement, lutealDetail.parentElement)
    })
  }
  appendElement(statsCard, 'p', 'bt-cycle-overview-note',
    'Counts cycles within your limits. Those you left out are not in it.')
}
