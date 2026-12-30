// Gives an element, and all in it, the colors the person picked for this cycle. What
// was not picked keeps its color from main.css. Estimates get the lighter version.

import { findPickedColor } from './findPickedColor.js'

const PHASE_VARIABLES = { period: '--color-phase-menstrual', follicular: '--color-phase-follicular', luteal: '--color-phase-luteal' }
const LINE_VARIABLES = { spotting: '--color-spotting', ovulation: '--color-ovulation' }

export function showCycleColors(targetElement, cycle) {
  const showColor = (variableName, colorValue) => (colorValue ? targetElement.style.setProperty(variableName, colorValue) : targetElement.style.removeProperty(variableName))
  const buildPair = ({ light, dark }) => 'light-dark(' + light + ', ' + dark + ')'
  for (const [partName, variableName] of Object.entries(PHASE_VARIABLES)) {
    const pickedColor = findPickedColor(cycle, partName)
    showColor(variableName, pickedColor && pickedColor.solid)
    showColor(variableName + '-faint', pickedColor && buildPair(pickedColor.faint))
    // White is readable on every color of the list.
    if (partName === 'follicular') showColor('--color-on-phase-follicular', pickedColor && 'var(--color-on-phase)')
  }
  for (const [partName, variableName] of Object.entries(LINE_VARIABLES)) {
    const pickedColor = findPickedColor(cycle, partName)
    showColor(variableName, pickedColor && buildPair(pickedColor.line))
  }
}
