// Whether a bubble has a light color, such as yellow: black would be easier to read on it
// than white. It keeps its brightness then (bouncingBubble.css). Its name is white all the
// same, with a dark edge.

import { calculateColorContrast } from './calculateColorContrast.js'
import { darkenHexColor } from './darkenHexColor.js'

// The tone behind the name on the other bubbles.
const TONE_BEHIND_NAME = 0.85

export function checkWhetherBubbleColorIsLight(bubbleHexColor) {
  return calculateColorContrast('#000000', darkenHexColor(bubbleHexColor, TONE_BEHIND_NAME)) > calculateColorContrast('#ffffff', bubbleHexColor)
}
