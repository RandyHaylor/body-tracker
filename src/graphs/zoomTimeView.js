// The part of the time that is shown after zooming in (zoomFactor above 1) or
// out, with centerTime staying where it is on the screen. Never past the
// bounds, and never less than an hour.
//   view, bounds: { startTime, endTime }

const SHORTEST_VIEW = 60 * 60 * 1000

export function zoomTimeView(view, bounds, centerTime, zoomFactor) {
  const formerLength = view.endTime - view.startTime
  const wantedLength = Math.max(formerLength / zoomFactor, Math.min(SHORTEST_VIEW, bounds.endTime - bounds.startTime))
  if (wantedLength >= bounds.endTime - bounds.startTime) return { ...bounds }
  const wantedStart = centerTime - (centerTime - view.startTime) * wantedLength / formerLength
  const startTime = Math.min(Math.max(wantedStart, bounds.startTime), bounds.endTime - wantedLength)
  return { startTime, endTime: startTime + wantedLength }
}
