// Returns the most-recent 'start' or 'end' duration-state seen on entries
// for the given topic name. Result shape: { state: 'start' | 'end' | 'none', timestamp: string | null }.
// Mirrors v1 src/topics/findLastTopicDurationState.ts verbatim.

export function findLastTopicDurationStateForTopicName(topicName, userEntries) {
  const startOrEndEntries = userEntries
    .filter(
      (userEntry) =>
        userEntry.topicName === topicName &&
        (userEntry.durationState === 'start' || userEntry.durationState === 'end')
    )
    .sort(
      (entryA, entryB) =>
        new Date(entryB.timestamp).getTime() - new Date(entryA.timestamp).getTime()
    );

  if (startOrEndEntries.length === 0) {
    return { state: 'none', timestamp: null };
  }

  const mostRecentStartOrEndEntry = startOrEndEntries[0];
  return {
    state: mostRecentStartOrEndEntry.durationState,
    timestamp: mostRecentStartOrEndEntry.timestamp,
  };
}
