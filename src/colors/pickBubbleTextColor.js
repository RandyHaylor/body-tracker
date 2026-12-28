// Black or white for the name on a bubble, whichever is easier to read there.
// Behind the name a bubble goes from its own color to a darker one at the lower
// right (bouncingBubble.css). White has the least contrast on the color itself,
// black on the darkest part.

import { calculateColorContrast } from './calculateColorContrast.js'
import { darkenHexColor } from './darkenHexColor.js'

const DARKEST_BEHIND_NAME = 0.85

export function pickBubbleTextColor(bubbleHexColor) {
  const blackContrast = calculateColorContrast('#000000', darkenHexColor(bubbleHexColor, DARKEST_BEHIND_NAME))
  return calculateColorContrast('#ffffff', bubbleHexColor) >= blackContrast ? '#ffffff' : '#000000'
}
