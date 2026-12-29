// Black or white for the name on a bubble, whichever is easier to read there.
// Behind a white name a bubble is darker than its own color (bouncingBubble.css). So
// both hold even in the worst case: white on the color itself, black on the darker one.

import { calculateColorContrast } from './calculateColorContrast.js'
import { darkenHexColor } from './darkenHexColor.js'

const DARKEST_BEHIND_NAME = 0.85

export function pickBubbleTextColor(bubbleHexColor) {
  const blackContrast = calculateColorContrast('#000000', darkenHexColor(bubbleHexColor, DARKEST_BEHIND_NAME))
  return calculateColorContrast('#ffffff', bubbleHexColor) >= blackContrast ? '#ffffff' : '#000000'
}
