// Builds one cycleEntries record for a reading the user picked on the
// New symptoms screen. Readings are NOT stored inside phases: each is its
// own dated record naming its cycle; its date never moves with a phase.

export function buildCycleEntryFromPickedReading({
  generateIdentifier,
  cycleIdentifier,
  readingItem,
  readingValue,
  readingTiming,
  whenIsoTimestamp,
  untilIsoTimestamp,
  recordedAtIsoTimestamp
}) {
  return {
    id: generateIdentifier(),
    cycleId: cycleIdentifier,
    item: readingItem,
    value: readingValue,
    timing: readingTiming,
    when: whenIsoTimestamp,
    // Only time ranges have an end.
    ...(untilIsoTimestamp ? { until: untilIsoTimestamp } : {}),
    recordedAt: recordedAtIsoTimestamp
  }
}
