// Lightens a hex color by moving RGB values toward 255 (white).
// Ported verbatim from v1: migrane-tracker_t_stitch/src/colors/lightenHexColor.ts
//
// Parameters:
//   hexColor - hex color string (with or without leading #)
//   factor   - lightening factor 0..1 (higher = lighter)
// Returns: lightened hex color string with leading #.

export function lightenHexColor(hexColor, factor) {
  const hexWithoutLeadingHash = hexColor.replace('#', '')

  const redComponent = parseInt(hexWithoutLeadingHash.slice(0, 2), 16)
  const greenComponent = parseInt(hexWithoutLeadingHash.slice(2, 4), 16)
  const blueComponent = parseInt(hexWithoutLeadingHash.slice(4, 6), 16)

  const lightenedRed = Math.min(255, Math.round(redComponent + (255 - redComponent) * factor))
  const lightenedGreen = Math.min(255, Math.round(greenComponent + (255 - greenComponent) * factor))
  const lightenedBlue = Math.min(255, Math.round(blueComponent + (255 - blueComponent) * factor))

  const convertByteToHexPair = (byteValue) => byteValue.toString(16).padStart(2, '0')
  return `#${convertByteToHexPair(lightenedRed)}${convertByteToHexPair(lightenedGreen)}${convertByteToHexPair(lightenedBlue)}`
}
