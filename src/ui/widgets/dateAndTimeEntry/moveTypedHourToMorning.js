// 11 typed in the afternoon, with PM still there, means this morning and not
// tonight: an hour after noon that has not started yet moves back by 12 hours.

const HOURS_PER_HALF_DAY = 12

export function moveTypedHourToMorning(isoTimestamp, nowTimestamp) {
  const typedTime = new Date(isoTimestamp)
  const startOfHour = new Date(isoTimestamp).setMinutes(0, 0, 0)
  if (typedTime.getHours() < HOURS_PER_HALF_DAY || startOfHour <= new Date(nowTimestamp).getTime()) return isoTimestamp
  typedTime.setHours(typedTime.getHours() - HOURS_PER_HALF_DAY)
  return typedTime.toISOString()
}
