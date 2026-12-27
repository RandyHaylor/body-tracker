// The color itself if it contrasts enough with every background; else moved
// toward black (on light backgrounds) or white, only as far as needed.

import { calculateColorContrast } from './calculateColorContrast.js'
import { darkenHexColor } from './darkenHexColor.js'
import { lightenHexColor } from './lightenHexColor.js'
import { pickReadableTextColor } from './pickReadableTextColor.js'

const STEP_COUNT = 100

export function moveColorToContrast(hexColor, backgroundHexColors, minimumContrast) {
  const movesToBlack = pickReadableTextColor(backgroundHexColors[0]) === '#000000'
  for (let i = 0; i <= STEP_COUNT; i++) {
    const movedColor = movesToBlack ? darkenHexColor(hexColor, 1 - i / STEP_COUNT) : lightenHexColor(hexColor, i / STEP_COUNT)
    if (backgroundHexColors.every((oneBackground) => calculateColorContrast(movedColor, oneBackground) >= minimumContrast)) return movedColor
  }
  return movesToBlack ? '#000000' : '#ffffff'
}
