// 1440 -> '24 h', 95 -> '1 h 35 m', 0 -> '0 m'. From two days on with days:
// 4500 -> '3 d 3 h'.

const MINUTES_PER_HOUR = 60
const MINUTES_PER_DAY = 1440

export function formatMinuteCount(minuteCount) {
  const dayCount = minuteCount >= 2 * MINUTES_PER_DAY ? Math.floor(minuteCount / MINUTES_PER_DAY) : 0
  const minutesBesideDays = minuteCount - dayCount * MINUTES_PER_DAY
  const parts = [[dayCount, 'd'], [Math.floor(minutesBesideDays / MINUTES_PER_HOUR), 'h'], [minutesBesideDays % MINUTES_PER_HOUR, 'm']]
  return parts.filter(([partCount]) => partCount > 0).map(([partCount, unitName]) => partCount + ' ' + unitName).join(' ') || '0 m'
}
