// The ID of new or restored data: when it was created, in milliseconds since 1970. It is
// always later than the IDs it follows, also when the clock of this device is slow.

export function createDataId(formerDataIds = []) {
  const formerTimes = formerDataIds.map(Number).filter(Number.isSafeInteger)
  return String(Math.max(Date.now(), ...formerTimes.map((oneTime) => oneTime + 1)))
}
