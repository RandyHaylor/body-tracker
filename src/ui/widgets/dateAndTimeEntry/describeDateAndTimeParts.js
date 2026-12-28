// ISO timestamp -> ['Dec 24,', '7:26 PM'], in another year ['Dec 24 2024,', '7:26 PM'].
// Two parts, so a narrow button breaks the line between them.

import { convertIsoTimestampToLocalCalendarDateString } from '../../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { formatClockTime } from '../../formatting/formatClockTime.js'
import { formatShortCalendarDate } from '../../formatting/formatShortCalendarDate.js'

export function describeDateAndTimeParts(isoTimestamp) {
  const yearNumber = new Date(isoTimestamp).getFullYear()
  const dateText = formatShortCalendarDate(convertIsoTimestampToLocalCalendarDateString(isoTimestamp))
  return [dateText + (yearNumber === new Date().getFullYear() ? '' : ' ' + yearNumber) + ',', formatClockTime(isoTimestamp)]
}
