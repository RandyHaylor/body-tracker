// The user's two colors, made usable: { light, dark }, each with the names from
// main.css. Large areas keep the picked color, unless it would disappear on the
// page. As text or as an outline it is moved until it is readable.
//   primary:   main buttons, selected choices, keys
//   secondary: outlines, switches, links, highlights

import surfaceColors from './surfaceColors.json' with { type: 'json' }
import { calculateColorContrast } from '../colors/calculateColorContrast.js'
import { darkenHexColor } from '../colors/darkenHexColor.js'
import { lightenHexColor } from '../colors/lightenHexColor.js'
import { moveColorToContrast } from '../colors/moveColorToContrast.js'
import { pickAreaShading } from '../colors/pickAreaShading.js'
import { pickReadableTextColor } from '../colors/pickReadableTextColor.js'

const TEXT_CONTRAST = 4.5
const OUTLINE_CONTRAST = 3
const VISIBLE_AREA_CONTRAST = 1.2

// A little lighter; darker where the text on it would become hard to read.
function pickHoverColor(areaColor, textColor) {
  const lighterColor = lightenHexColor(areaColor, 0.15)
  return calculateColorContrast(lighterColor, textColor) >= TEXT_CONTRAST && lighterColor !== areaColor ? lighterColor : darkenHexColor(areaColor, 0.85)
}

function pickKnobColor(switchColor) {
  return calculateColorContrast('#ffffff', switchColor) >= OUTLINE_CONTRAST ? '#ffffff' : '#000000'
}

function buildColorsForMode({ primary, secondary }, surfacesByName) {
  const everySurface = Object.values(surfacesByName)
  const accentColor = moveColorToContrast(primary, [surfacesByName.background, surfacesByName.surface], VISIBLE_AREA_CONTRAST)
  const textOnAccent = pickReadableTextColor(accentColor)
  const { shineColor, shadeColor } = pickAreaShading(accentColor, textOnAccent)
  const outlineColor = moveColorToContrast(secondary, everySurface, OUTLINE_CONTRAST)
  return {
    '--color-accent': accentColor,
    '--color-accent-hover': pickHoverColor(accentColor, textOnAccent),
    '--color-on-accent': textOnAccent,
    '--color-accent-shine': shineColor,
    '--color-accent-shade': shadeColor,
    '--color-accent-text': moveColorToContrast(primary, everySurface, TEXT_CONTRAST),
    '--color-accent-light': moveColorToContrast(secondary, everySurface, TEXT_CONTRAST),
    '--color-accent-bright': outlineColor,
    '--color-outline': outlineColor,
    '--color-switch-on': outlineColor,
    '--color-on-switch': pickKnobColor(outlineColor)
  }
}

export function buildAccentColors(pickedColors) {
  return { light: buildColorsForMode(pickedColors, surfaceColors.light), dark: buildColorsForMode(pickedColors, surfaceColors.dark) }
}
