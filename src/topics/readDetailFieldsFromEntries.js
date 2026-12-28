// What a detail was: number or text, temperature. Whatever any entry has data for
// is on. Whether its number is a temperature, the latest entry with a number decides.
//   latestEntriesFirst: entries of the topic, the latest first

export function readDetailFieldsFromEntries(detailId, latestEntriesFirst) {
  const loggedDetails = latestEntriesFirst.flatMap((oneEntry) => oneEntry.details || []).filter((oneDetail) => oneDetail.detailId === detailId)
  const latestNumber = loggedDetails.find((oneDetail) => typeof oneDetail.numericValue === 'number')
  return {
    numeric: { enabled: Boolean(latestNumber), defaultValue: 0, ...(latestNumber?.unit ? { isTemperature: true } : {}) },
    text: { enabled: loggedDetails.some((oneDetail) => oneDetail.textValue), defaultValue: '' }
  }
}
