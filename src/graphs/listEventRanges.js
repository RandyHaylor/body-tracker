// From when to when something with a start and an end went on, from the entries
// of one topic: [{ startTime, endTime }], in milliseconds. As in version 1: a
// start without an end goes on to the last entry, and an end without a start
// comes from the first.

export function listEventRanges(topicEntries) {
  const entryTimes = topicEntries.map((oneEntry) => new Date(oneEntry.timestamp).getTime())
  const eventRanges = []
  let openStartTime = null
  const timedStates = topicEntries
    .map((oneEntry, entryIndex) => ({ durationState: oneEntry.durationState, entryTime: entryTimes[entryIndex] }))
    .filter(({ durationState }) => durationState === 'start' || durationState === 'end')
    .sort((leftState, rightState) => leftState.entryTime - rightState.entryTime)
  for (const { durationState, entryTime } of timedStates) {
    if (durationState === 'start') {
      openStartTime = entryTime
      continue
    }
    eventRanges.push({ startTime: openStartTime === null ? Math.min(...entryTimes) : openStartTime, endTime: entryTime })
    openStartTime = null
  }
  if (openStartTime !== null) eventRanges.push({ startTime: openStartTime, endTime: Math.max(...entryTimes) })
  return eventRanges
}
