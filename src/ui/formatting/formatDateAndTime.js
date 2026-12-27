// ISO timestamp -> 'Dec 3, 8:45 AM' in the user's own time zone.

import { convertIsoTimestampToLocalCalendarDateString } from '../../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { formatClockTime } from './formatClockTime.js'
import { formatShortCalendarDate } from './formatShortCalendarDate.js'

export function formatDateAndTime(isoTimestamp) {
  return formatShortCalendarDate(convertIsoTimestampToLocalCalendarDateString(isoTimestamp)) + ', ' + formatClockTime(isoTimestamp)
}
