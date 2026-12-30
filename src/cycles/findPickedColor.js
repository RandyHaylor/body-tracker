// The color the person picked for one part of the cycle, from the list, or undefined.
//   partName: 'period', 'spotting', 'follicular', 'luteal' or 'ovulation'
//   cycle.pickedColors: { [partName]: colorName }

import cycleColors from '../policy/cycleColors.json' with { type: 'json' }

export function findPickedColor(cycle, partName) {
  const pickedColors = (cycle && cycle.pickedColors) || {}
  return cycleColors.colors.find((oneColor) => oneColor.colorName === pickedColors[partName])
}
