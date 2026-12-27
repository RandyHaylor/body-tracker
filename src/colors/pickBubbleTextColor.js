// Black or white for the name on a bubble. The bubble is shaded, so behind the
// name its color is darker than the color itself: white where that is dark
// enough for it, else black.

import { calculateColorContrast } from './calculateColorContrast.js'
import { darkenHexColor } from './darkenHexColor.js'

const SHADE_FACTOR = 0.86
const READABLE_CONTRAST = 4.5

export function pickBubbleTextColor(bubbleHexColor) {
  return calculateColorContrast('#ffffff', darkenHexColor(bubbleHexColor, SHADE_FACTOR)) >= READABLE_CONTRAST ? '#ffffff' : '#000000'
}
