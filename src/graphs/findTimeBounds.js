// The time from the first to the last thing in these sources: { startTime,
// endTime }, or null if there is nothing. One moment alone gets half a day on
// either side.

const HALF_DAY = 12 * 60 * 60 * 1000

export function findTimeBounds(sources) {
  const allTimes = sources.flatMap(({ series, eventRanges, phases }) => series
    .flatMap((oneSeries) => oneSeries.points.flatMap((onePoint) => [onePoint.time, onePoint.endTime || onePoint.time]))
    .concat(eventRanges.concat(phases).flatMap((oneRange) => [oneRange.startTime, oneRange.endTime])))
  if (allTimes.length === 0) return null
  const startTime = allTimes.reduce((earliestTime, oneTime) => Math.min(earliestTime, oneTime))
  const endTime = allTimes.reduce((latestTime, oneTime) => Math.max(latestTime, oneTime))
  return startTime === endTime ? { startTime: startTime - HALF_DAY, endTime: endTime + HALF_DAY } : { startTime, endTime }
}
