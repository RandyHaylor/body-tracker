// What a detail was: number or text, default values, temperature. As a copy of the
// topic describes it, and whatever any entry has data for is on. Whether its
// number is a temperature, the latest entry with a number decides.
//   latestEntriesFirst: entries of the topic, the latest first
//   copiedFields:       enabledFields from the copy, or undefined

const NO_FIELDS = { numeric: { enabled: false, defaultValue: 0 }, text: { enabled: false, defaultValue: '' } }

export function readDetailFieldsFromEntries(detailName, latestEntriesFirst, copiedFields) {
  const loggedDetails = latestEntriesFirst.flatMap((oneEntry) => oneEntry.details).filter((oneDetail) => oneDetail.detailName === detailName)
  const numeric = { ...NO_FIELDS.numeric, ...copiedFields?.numeric }
  const text = { ...NO_FIELDS.text, ...copiedFields?.text }
  const latestNumber = loggedDetails.find((oneDetail) => typeof oneDetail.numericValue === 'number')
  if (latestNumber) {
    numeric.enabled = true
    if (latestNumber.unit) numeric.isTemperature = true
    else delete numeric.isTemperature
  }
  if (loggedDetails.some((oneDetail) => oneDetail.textValue)) text.enabled = true
  return { numeric, text }
}
