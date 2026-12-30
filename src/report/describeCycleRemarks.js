// What is special about a cycle (see listFinishedCycles), as texts for a report.

export function describeCycleRemarks({ isInterrupted, touchesCloseStart, isLeftOut }) {
  const remarks = []
  if (isInterrupted) remarks.push('not counted as one cycle')
  else if (touchesCloseStart) remarks.push('not part of the averages')
  if (isLeftOut) remarks.push('marked as unusual')
  return remarks
}
