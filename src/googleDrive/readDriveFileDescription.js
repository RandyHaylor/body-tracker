// A file as Google describes it, in the app's words. DRIVE_FILE_FIELDS must be asked
// for: without "fields", Google leaves most of it out.
//   role       'active', 'backup' or 'kept' (a permanent copy)
//   day        'YYYY-MM-DD', the day of the content, on backups and kept copies
//   version    the ID of the present content. It changes with every save
//   keptFrom   on copies: the version they were made from
// These marks can only be read by this app. People may rename the files.

export const DRIVE_FILE_FIELDS = 'id,headRevisionId,sha256Checksum,size,createdTime,modifiedTime,trashed,appProperties'

export function readDriveFileDescription(googleFile) {
  const { role, day, keptFrom } = googleFile.appProperties || {}
  return {
    id: googleFile.id,
    version: googleFile.headRevisionId,
    checksum: googleFile.sha256Checksum,
    sizeInBytes: Number(googleFile.size),
    createdTime: googleFile.createdTime,
    modifiedTime: googleFile.modifiedTime,
    isInTrash: Boolean(googleFile.trashed),
    role, day, keptFrom
  }
}
