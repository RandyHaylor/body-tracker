// The shade on a bubble in the user's primary color: black with an alpha, as
// strong as the text on it can take.

import { calculateColorContrast } from './calculateColorContrast.js'
import { darkenHexColor } from './darkenHexColor.js'

const STRONGEST_SHADE = 0.32
const READABLE_CONTRAST = 4.5
const STEP_SIZE = 0.01

export function pickAreaShadeColor(areaColor, textColor) {
  let strength = STRONGEST_SHADE
  while (strength > 0 && calculateColorContrast(darkenHexColor(areaColor, 1 - strength), textColor) < READABLE_CONTRAST) strength -= STEP_SIZE
  return '#000000' + Math.floor(Math.max(0, strength) * 255).toString(16).padStart(2, '0')
}
