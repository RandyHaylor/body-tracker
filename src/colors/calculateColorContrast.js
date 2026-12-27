// WCAG contrast of two hex colors, 1 to 21. Text needs 4.5; outlines and large
// text 3.

function calculateLuminance(hexColor) {
  const digits = hexColor.length === 4 ? [...hexColor.slice(1)].map((oneDigit) => oneDigit + oneDigit).join('') : hexColor.slice(1)
  const [red, green, blue] = [0, 2, 4].map((startIndex) => {
    const share = parseInt(digits.slice(startIndex, startIndex + 2), 16) / 255
    return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

export function calculateColorContrast(oneHexColor, otherHexColor) {
  const [darkerLuminance, lighterLuminance] = [oneHexColor, otherHexColor].map(calculateLuminance).sort((left, right) => left - right)
  return (lighterLuminance + 0.05) / (darkerLuminance + 0.05)
}
