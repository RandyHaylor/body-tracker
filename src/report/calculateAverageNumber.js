// The average of the numbers of listed items (see listOverviewItems), with one decimal, or
// null if none of them has a number.

export function calculateAverageNumber(listedItems) {
  const numericValues = listedItems.map((oneItem) => oneItem.numericValue).filter((oneValue) => typeof oneValue === 'number')
  if (numericValues.length === 0) return null
  return Math.round(numericValues.reduce((valueSum, oneValue) => valueSum + oneValue, 0) / numericValues.length * 10) / 10
}
