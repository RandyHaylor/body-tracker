// A file as Google describes it, in the app's words. DRIVE_FILE_FIELDS must be asked
// for: without "fields", Google leaves most of it out.
//   role         'active': the one file in use. 'backup': the schedule may remove it.
//                'kept': a backup that stays. The name decides which it is (see
//                buildDataFileName.js). For any other name, a mark of the app does
//   day          'YYYY-MM-DD', the day of the content, on backups
//   contentMark  the same for the same content, and another one for any other: Google's
//                checksum, or if there is none, the size and the time of the last save
// The marks can only be read by this app.

import { parseDataFileName } from './parseDataFileName.js'

export const DRIVE_FILE_FIELDS = 'id,name,sha256Checksum,size,createdTime,modifiedTime,trashed,appProperties'

function readRole(fileName, markedRole) {
  const nameParts = parseDataFileName(fileName)
  if (!nameParts) return markedRole
  if (nameParts.tier) return 'backup'
  return nameParts.backupNumber === 0 ? 'active' : 'kept'
}

export function readDriveFileDescription(googleFile) {
  const { role, day } = googleFile.appProperties || {}
  return {
    id: googleFile.id,
    name: googleFile.name,
    checksum: googleFile.sha256Checksum,
    contentMark: googleFile.sha256Checksum || googleFile.size + ' ' + googleFile.modifiedTime,
    sizeInBytes: Number(googleFile.size),
    createdTime: googleFile.createdTime,
    modifiedTime: googleFile.modifiedTime,
    isInTrash: Boolean(googleFile.trashed),
    role: readRole(googleFile.name, role), day
  }
}
