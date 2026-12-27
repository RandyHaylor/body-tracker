// Black or white, whichever contrasts more. That is at least 4.5 on any color.

import { calculateColorContrast } from './calculateColorContrast.js'

export function pickReadableTextColor(backgroundHexColor) {
  return calculateColorContrast('#ffffff', backgroundHexColor) >= calculateColorContrast('#000000', backgroundHexColor) ? '#ffffff' : '#000000'
}
