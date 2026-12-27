// { hue: 0 to 360, saturation: 0 to 1, brightness: 0 to 1 }

export function convertHexColorToHsv(hexColor) {
  const [red, green, blue] = [1, 3, 5].map((startIndex) => parseInt(hexColor.slice(startIndex, startIndex + 2), 16) / 255)
  const brightness = Math.max(red, green, blue)
  const colorRange = brightness - Math.min(red, green, blue)
  let hueSixth = 0
  if (colorRange > 0) {
    if (brightness === red) hueSixth = ((green - blue) / colorRange + 6) % 6
    else if (brightness === green) hueSixth = (blue - red) / colorRange + 2
    else hueSixth = (red - green) / colorRange + 4
  }
  return { hue: hueSixth * 60, saturation: brightness === 0 ? 0 : colorRange / brightness, brightness }
}
