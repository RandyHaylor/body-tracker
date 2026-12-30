// 1 -> '1 day', 5 -> '5 days'

export function formatDayCount(dayCount) {
  return dayCount + (dayCount === 1 ? ' day' : ' days')
}
