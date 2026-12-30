// Reads the name of a data file, see buildDataFileName.js. Returns
// { dataId, uploadTimestamp, tier, backupNumber }, or null for any other name. The file in
// use has the tier null and the backupNumber 0.

const NAME_PATTERN = /^bodytrackerdata-([\da-f-]+)-(\d{13})(?:-(daily|weekly|4weekly|24weekly)|-bak(\d*))?(?:\.btenc)?$/

export function parseDataFileName(fileName) {
  const [, dataId, timestampText, tier = null, backupText] = NAME_PATTERN.exec(fileName || '') || []
  if (!dataId) return null
  return { dataId, uploadTimestamp: Number(timestampText), tier, backupNumber: backupText === undefined ? 0 : Number(backupText || 1) }
}
