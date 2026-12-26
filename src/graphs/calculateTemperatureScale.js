// The degrees a graph covers: { lowest, highest, ticks }. Fits every value, and
// spans at least 2 °F or 1 °C, so tiny differences are not drawn as large ones.
// These numbers are about drawing, not about health.

const SMALLEST_SPAN = 1
const HIGHEST_CELSIUS = 50
const TICK_STEPS = [0.2, 0.5, 1, 2, 5, 10]
const MOST_STEPS = 6

export function calculateTemperatureScale(temperatures) {
  const lowestValue = temperatures.reduce((lowestSoFar, oneValue) => Math.min(lowestSoFar, oneValue))
  const highestValue = temperatures.reduce((highestSoFar, oneValue) => Math.max(highestSoFar, oneValue))
  const smallestSpan = highestValue > HIGHEST_CELSIUS ? 2 * SMALLEST_SPAN : SMALLEST_SPAN
  const halfSpan = Math.max(highestValue - lowestValue, smallestSpan) / 2
  const middleValue = (lowestValue + highestValue) / 2
  const tickStep = TICK_STEPS.find((oneStep) => 2 * halfSpan / oneStep <= MOST_STEPS) || TICK_STEPS.at(-1)
  const firstStepNumber = Math.floor((middleValue - halfSpan) / tickStep + 0.0001)
  const lastStepNumber = Math.ceil((middleValue + halfSpan) / tickStep - 0.0001)
  const ticks = Array.from({ length: lastStepNumber - firstStepNumber + 1 },
    (unusedValue, stepIndex) => Math.round((firstStepNumber + stepIndex) * tickStep * 10) / 10)
  return { lowest: ticks[0], highest: ticks.at(-1), ticks }
}
