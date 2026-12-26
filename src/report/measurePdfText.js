// How wide a text is in Helvetica, in points.

import { encodePdfCharacter } from './encodePdfCharacter.js'

// Helvetica's character widths for codes 32 to 126, in 1/1000 of the size.
const CHARACTER_WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278,
  584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944,
  667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500,
  278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584
]
const WIDEST_CHARACTER = 1015

export function measurePdfText(text, fontSize) {
  return Array.from(text).reduce(
    (widthSum, oneCharacter) => widthSum + (CHARACTER_WIDTHS[encodePdfCharacter(oneCharacter) - 32] || WIDEST_CHARACTER), 0
  ) * fontSize / 1000
}
