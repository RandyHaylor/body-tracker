// Which points of a line are joined: [[point, ...], ...]. For something with a
// start and an end, only those of the same event, so the line never suggests
// that anything was logged in between. Without events, all of them.
//   points:      [{ time }], oldest first
//   eventRanges: see listEventRanges

export function splitPointsByEvent(points, eventRanges) {
  if (eventRanges.length === 0) return [points]
  const findEventIndex = ({ time }) => eventRanges.findIndex((oneRange) => time >= oneRange.startTime && time <= oneRange.endTime)
  const joinedGroups = []
  let formerEventIndex = -1
  for (const onePoint of points) {
    const eventIndex = findEventIndex(onePoint)
    if (eventIndex !== -1 && eventIndex === formerEventIndex) joinedGroups.at(-1).push(onePoint)
    else joinedGroups.push([onePoint])
    formerEventIndex = eventIndex
  }
  return joinedGroups
}
