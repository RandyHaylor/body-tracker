// The shine and the shade on a round, solid area such as a key, as strong as the
// text on it can take: { shineColor, shadeColor }, white and black with an alpha.

import { calculateColorContrast } from './calculateColorContrast.js'
import { darkenHexColor } from './darkenHexColor.js'
import { lightenHexColor } from './lightenHexColor.js'

const STRONGEST_SHINE = 0.41
const STRONGEST_SHADE = 0.23
const READABLE_CONTRAST = 4.5
const STEP_SIZE = 0.01

function findStrength(strongest, readShadedColor, textColor) {
  let strength = strongest
  while (strength > 0 && calculateColorContrast(readShadedColor(strength), textColor) < READABLE_CONTRAST) strength -= STEP_SIZE
  return Math.max(0, strength)
}

const formatAlpha = (strength) => Math.floor(strength * 255).toString(16).padStart(2, '0')

export function pickAreaShading(areaColor, textColor) {
  return {
    shineColor: '#ffffff' + formatAlpha(findStrength(STRONGEST_SHINE, (strength) => lightenHexColor(areaColor, strength), textColor)),
    shadeColor: '#000000' + formatAlpha(findStrength(STRONGEST_SHADE, (strength) => darkenHexColor(areaColor, 1 - strength), textColor))
  }
}
