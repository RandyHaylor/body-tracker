// A topic's color as text on the page and on cards, for style.setProperty: moved
// only where it could not be read, for each mode.

import surfaceColors from './surfaceColors.json' with { type: 'json' }
import { moveColorToContrast } from '../colors/moveColorToContrast.js'
import { checkWhetherLightModeIsSupported } from './checkWhetherLightModeIsSupported.js'

const TEXT_CONTRAST = 4.5

export function buildReadableTopicColor(topicHexColor) {
  const [lightColor, darkColor] = [surfaceColors.light, surfaceColors.dark]
    .map(({ background, surface }) => moveColorToContrast(topicHexColor, [background, surface], TEXT_CONTRAST))
  return checkWhetherLightModeIsSupported() ? 'light-dark(' + lightColor + ', ' + darkColor + ')' : darkColor
}
