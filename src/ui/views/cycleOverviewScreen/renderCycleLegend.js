// What the marks of the calendar mean, and where the estimates come from.
//
// Signature: renderCycleLegend(parentElement, { cycle, cycleWords, hasEstimates, hasEstimatedStarts, hasOvulation, isInPanel? })
//   isInPanel: the note is below the estimates, without the number that opens the sources:
//              any tap closes that panel.

import { buildDashedCircleSvgMarkup } from '../../widgets/dashedCircle/buildDashedCircleSvgMarkup.js'
import { createSourceNumbers } from '../../widgets/sourceNumbers/createSourceNumbers.js'

const FOOTNOTE_TEXT = '* Estimates based on your averages and published research.'

export function renderCycleLegend(parentElement, { cycle, cycleWords, hasEstimates, hasEstimatedStarts, hasOvulation, isInPanel = false }) {
  const ownerDocument = parentElement.ownerDocument
  function appendElement(containerElement, tagName, className, textContent) {
    const createdElement = ownerDocument.createElement(tagName)
    createdElement.className = className
    if (textContent !== undefined) createdElement.textContent = textContent
    containerElement.appendChild(createdElement)
    return createdElement
  }
  let lastGroupElement = null
  function appendLegendGroup(groupName) {
    const groupElement = appendElement(legendElement, 'div', 'bt-cycle-calendar-legend-group')
    appendElement(groupElement, 'b', 'bt-cycle-calendar-legend-name', groupName)
    lastGroupElement = groupElement
    return function appendLegendItem(itemName, swatchClassName, swatchText) {
      const legendItem = appendElement(groupElement, 'span', 'bt-cycle-calendar-legend-item')
      const swatchElement = appendElement(legendItem, 'i', 'bt-cycle-calendar-legend-swatch ' + swatchClassName, swatchText)
      appendElement(legendItem, 'span', '', itemName)
      return swatchElement
    }
  }

  const legendElement = appendElement(parentElement, 'div', 'bt-cycle-calendar-legend')
  const appendLogged = appendLegendGroup('Logged')
  appendLogged(cycleWords.period, 'bt-cycle-overview-phase--menstrual bt-cycle-calendar-bar--logged')
  appendLogged('Entries', 'bt-cycle-calendar-legend-swatch--entries', '1')
  appendLogged(cycleWords.spotting, 'bt-cycle-calendar-legend-swatch--spotting')
  if ((cycle.recordedBreaks || []).length > 0) appendLogged(cycleWords.notHavingPeriods, 'bt-cycle-calendar-legend-swatch--no-periods')
  if (!hasEstimates) return
  const appendEstimate = appendLegendGroup('Estimates*')
  appendEstimate(cycleWords.period, 'bt-cycle-overview-phase--menstrual bt-cycle-calendar-bar--estimated')
  if (hasEstimatedStarts) {
    const smallCircle = buildDashedCircleSvgMarkup({ diameter: 10, lineWidth: 1, dashCount: 6 })
    appendEstimate(cycleWords.period + ' start', 'bt-cycle-calendar-legend-swatch--start').innerHTML = smallCircle
      + buildDashedCircleSvgMarkup({ diameter: 14, lineWidth: 2.5, dashCount: 7 }) + smallCircle
  }
  appendEstimate(cycleWords.follicular, 'bt-cycle-overview-phase--follicular bt-cycle-calendar-bar--estimated')
  appendEstimate(cycleWords.luteal, 'bt-cycle-overview-phase--luteal bt-cycle-calendar-bar--estimated' + (hasEstimatedStarts ? ' bt-cycle-calendar-legend-swatch--below-start' : ''))
  if (hasOvulation) appendEstimate(cycleWords.ovulation, 'bt-cycle-calendar-legend-swatch--ovulation')
  if (isInPanel) appendElement(lastGroupElement, 'p', 'bt-cycle-overview-note', FOOTNOTE_TEXT)
  else createSourceNumbers(parentElement)(appendElement(parentElement, 'p', 'bt-cycle-overview-note', FOOTNOTE_TEXT), 'calendarEstimates')
}
