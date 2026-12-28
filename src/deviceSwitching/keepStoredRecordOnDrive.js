// Saves the data of this device as a permanent copy on Google Drive, encrypted as it
// is stored here. Throws a GoogleDriveProblem, also if it did not arrive whole.

import { convertIsoTimestampToLocalCalendarDateString } from '../cycles/convertIsoTimestampToLocalCalendarDateString.js'
import { checkWhetherDriveFileIsWhole } from '../googleDrive/checkWhetherDriveFileIsWhole.js'
import { createDriveFile } from '../googleDrive/createDriveFile.js'
import { GoogleDriveProblem } from '../googleDrive/googleDriveProblem.js'
import { writeDataFileText } from '../persistence/writeDataFileText.js'

export async function keepStoredRecordOnDrive(accessToken, storedRecord) {
  const calendarDate = convertIsoTimestampToLocalCalendarDateString(new Date().toISOString())
  const contentText = writeDataFileText(storedRecord)
  const keptFile = await createDriveFile(accessToken, { name: `body-tracker-kept-${calendarDate}.btenc`, contentText, marks: { role: 'kept', day: calendarDate } })
  if (!await checkWhetherDriveFileIsWhole(keptFile, new TextEncoder().encode(contentText))) throw new GoogleDriveProblem('refused')
}
