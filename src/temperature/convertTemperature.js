// A temperature in another unit ('F' or 'C'), to one decimal. In the same unit
// it stays exactly as it was entered.

export function convertTemperature(temperature, fromUnit, toUnit) {
  if (fromUnit === toUnit) return temperature
  const convertedTemperature = toUnit === 'F' ? temperature * 9 / 5 + 32 : (temperature - 32) * 5 / 9
  return Math.round(convertedTemperature * 10) / 10
}
