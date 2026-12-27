// The other way round: see convertHexColorToHsv.

export function convertHsvToHexColor({ hue, saturation, brightness }) {
  const readChannel = (channelOffset) => {
    const sixth = (channelOffset + hue / 60) % 6
    return brightness * (1 - saturation * Math.max(0, Math.min(sixth, 4 - sixth, 1)))
  }
  return '#' + [5, 3, 1].map((channelOffset) => Math.round(readChannel(channelOffset) * 255).toString(16).padStart(2, '0')).join('')
}
