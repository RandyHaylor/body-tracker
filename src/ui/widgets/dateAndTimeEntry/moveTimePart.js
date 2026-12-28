// An ISO time with one part changed, in the user's own time zone:
//   partName: 'year', 'month' (0-11), 'day' (1-31), 'hour' (0-23) or 'minute'
// A month that is too short takes its last day. Minutes stay in the same hour,
// also in one that comes twice. An hour that a clock change skips is passed: one
// step down goes to the hour before it, everything else to the one after it.

const MILLISECONDS_PER_MINUTE = 60000
const HOURS_PER_DAY = 24

export function moveTimePart(isoTimestamp, partName, partNumber) {
  const formerTime = new Date(isoTimestamp)
  if (partName === 'minute') {
    return new Date(formerTime.getTime() + (partNumber - formerTime.getMinutes()) * MILLISECONDS_PER_MINUTE).toISOString()
  }
  const { year, month, day, hour } = {
    year: formerTime.getFullYear(), month: formerTime.getMonth(), day: formerTime.getDate(), hour: formerTime.getHours(), [partName]: partNumber
  }
  const lastDayOfMonth = new Date(year, month + 1, 0).getDate()
  const buildTime = (hourNumber) => new Date(year, month, Math.min(day, lastDayOfMonth), hourNumber, formerTime.getMinutes())
  const movedTime = buildTime(hour)
  if (partName !== 'hour' || movedTime.getHours() === hour) return movedTime.toISOString()
  const isOneStepDown = (hour + 1) % HOURS_PER_DAY === formerTime.getHours()
  return buildTime((hour + (isOneStepDown ? HOURS_PER_DAY - 1 : 1)) % HOURS_PER_DAY).toISOString()
}
