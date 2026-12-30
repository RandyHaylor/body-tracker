// { dataId, uploadTimestamp } of a file on Google Drive for the name of its backup. If
// its name was changed, the ID is 0 and the timestamp is noon of the day of the content,
// or for a file without that mark Google's time of the last save.

import { parseDataFileName } from '../googleDrive/parseDataFileName.js'

export function readDataFileNameParts(driveFile) {
  const { dataId = '0', uploadTimestamp = Date.parse(driveFile.day ? driveFile.day + 'T12:00:00.000Z' : driveFile.modifiedTime) } = parseDataFileName(driveFile.name) || {}
  return { dataId, uploadTimestamp }
}
