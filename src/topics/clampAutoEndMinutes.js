// An auto-end time inside its limits (see topicTimeRange.json); the standard one
// if there is none.

import topicTimeRange from './topicTimeRange.json' with { type: 'json' }

export function clampAutoEndMinutes(minuteCount) {
  const { standard, lowest, highest } = topicTimeRange.autoEndMinutes
  if (!Number.isFinite(minuteCount)) return standard
  return Math.min(Math.max(minuteCount, lowest), highest)
}
