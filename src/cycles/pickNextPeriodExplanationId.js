// Which policy explanation is true for this cycle's predicted periods. It
// follows calculateCyclePattern: the date comes from the entered length, from
// the logs, or from both.

export function pickNextPeriodExplanationId(cycle) {
  const { usualCycleLengthDays } = cycle.setupAnswers || {}
  if (!usualCycleLengthDays || cycle.timingMode === 'logsOnly') return 'nextPeriodFromLogs'
  return cycle.timingMode === 'fixed' ? 'nextPeriodFromEnteredLength' : 'nextPeriodFromEnteredLengthAndLogs'
}
