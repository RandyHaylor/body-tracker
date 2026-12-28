// Any stored value as text, to compare two of them. The fields are sorted: the app can
// build the same record anew with its fields in another order.

const sortFields = (unusedKey, value) => (value && typeof value === 'object' && !Array.isArray(value)
  ? Object.fromEntries(Object.entries(value).sort(([leftName], [rightName]) => (leftName < rightName ? -1 : 1)))
  : value)

export function writeInFixedOrder(value) {
  return JSON.stringify(value, sortFields)
}
