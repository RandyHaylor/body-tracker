// The day of a file's content, 'YYYY-MM-DD', by Google's time for the last save and in
// the time zone of this device. The device's own clock has no say in it.

import { convertIsoTimestampToLocalCalendarDateString } from '../cycles/convertIsoTimestampToLocalCalendarDateString.js'

export function readDayOfDriveFile(driveFile) {
  return convertIsoTimestampToLocalCalendarDateString(driveFile.modifiedTime)
}
