// The part of the time that is shown, moved by a number of milliseconds. Stops at
// the bounds.

export function moveTimeView(view, bounds, movedTime) {
  const viewLength = view.endTime - view.startTime
  const startTime = Math.min(Math.max(view.startTime + movedTime, bounds.startTime), bounds.endTime - viewLength)
  return { startTime, endTime: startTime + viewLength }
}
