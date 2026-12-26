// Darkens a hex color by reducing luminance while preserving hue.
// Ported verbatim from v1: migrane-tracker_t_stitch/src/colors/darkenHexColor.ts
//
// Parameters:
//   hexColor - hex color string (with or without leading #)
//   factor   - darkening factor 0..1 (default 0.65; lower = darker)
// Returns: darkened hex color string with leading #.

export function darkenHexColor(hexColor, factor = 0.65) {
  const hexWithoutLeadingHash = hexColor.replace('#', '')

  const redComponent = parseInt(hexWithoutLeadingHash.slice(0, 2), 16)
  const greenComponent = parseInt(hexWithoutLeadingHash.slice(2, 4), 16)
  const blueComponent = parseInt(hexWithoutLeadingHash.slice(4, 6), 16)

  const darkenedRed = Math.max(0, Math.floor(redComponent * factor))
  const darkenedGreen = Math.max(0, Math.floor(greenComponent * factor))
  const darkenedBlue = Math.max(0, Math.floor(blueComponent * factor))

  const convertByteToHexPair = (byteValue) => byteValue.toString(16).padStart(2, '0')
  return `#${convertByteToHexPair(darkenedRed)}${convertByteToHexPair(darkenedGreen)}${convertByteToHexPair(darkenedBlue)}`
}
