// Pure function: given the current filename (or null) and the list of
// Google Drive files in the body-tracker-user-data folder, return the
// newest file iff its modifiedTime is strictly newer than the timestamp
// embedded in the current filename. Mirrors v1 getNewerGoogleDriveBackup
// (lines 663-710) — but without the network/IO bits, and with two v1 bugs
// fixed: the filename time is UTC (v1 read it as local time), and our own
// last upload never counts as newer (Drive stamps it after the name is made;
// merging it back would undo deletions).

const TIMESTAMP_PATTERN = /(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})/

export function findNewerGoogleDriveBackupFilenameThanCurrent(
  currentFileName,
  fileList
) {
  if (!currentFileName) return null
  if (!Array.isArray(fileList) || fileList.length === 0) return null

  const filenameTimestampMatch = currentFileName.match(TIMESTAMP_PATTERN)
  if (!filenameTimestampMatch) return null

  const currentTimestamp = `${filenameTimestampMatch[1]}T${filenameTimestampMatch[2]}:${filenameTimestampMatch[3]}:${filenameTimestampMatch[4]}Z`
  const currentTime = new Date(currentTimestamp).getTime()

  const newestFileInList = fileList.reduce((newestSoFar, candidateFile) => {
    const candidateModifiedTime = new Date(candidateFile.modifiedTime).getTime()
    const newestSoFarModifiedTime = new Date(newestSoFar.modifiedTime).getTime()
    return candidateModifiedTime > newestSoFarModifiedTime ? candidateFile : newestSoFar
  })

  if (newestFileInList.name === currentFileName) return null
  const newestModifiedTime = new Date(newestFileInList.modifiedTime).getTime()
  return newestModifiedTime > currentTime ? newestFileInList : null
}
