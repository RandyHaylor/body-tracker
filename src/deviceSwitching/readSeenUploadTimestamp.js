// Whether this device already has everything that is in a file on Google Drive, found out
// without downloading it. Returns the upload timestamp of the file if so, else null.
// The name decides: the ID of the data and a timestamp of this device's list. Two cases
// need the checksum that Google sends with the name:
//   - the name is that of the last upload, but somebody put other content into the file
//   - somebody renamed the file, but the content is that of the last upload
//   syncState: see completeDriveSyncState.js

import { parseDataFileName } from '../googleDrive/parseDataFileName.js'

export function readSeenUploadTimestamp(driveFile, { uploadTimestamps, contentOnDrive }, dataId) {
  const nameParts = parseDataFileName(driveFile.name)
  if (nameParts && nameParts.dataId !== dataId) return null
  if (contentOnDrive?.contentMark === driveFile.contentMark) return contentOnDrive.uploadTimestamp
  if (!nameParts || nameParts.uploadTimestamp === contentOnDrive?.uploadTimestamp) return null
  return uploadTimestamps.includes(nameParts.uploadTimestamp) ? nameParts.uploadTimestamp : null
}
