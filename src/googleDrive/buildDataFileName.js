// The name of a data file on Google Drive says what it is, so that it need not be
// downloaded to find out (user, 2026-12-30):
//   bodytrackerdata-<data ID>-<upload timestamp>.btenc         the one file in use
//   bodytrackerdata-<data ID>-<upload timestamp>-daily.btenc   a backup of the schedule:
//     -daily, -weekly, -4weekly or -24weekly (see chooseBackupTiers.js)
//   bodytrackerdata-<data ID>-<upload timestamp>-bak.btenc     a file that was replaced or
//     not chosen. If there already is another one of that name: -bak2, -bak3 and so on
//   nameParts: { dataId, uploadTimestamp, tier?: 'daily' and so on, backupNumber?: 1 for -bak }

export function buildDataFileName({ dataId, uploadTimestamp, tier, backupNumber = 0 }) {
  const bakEnding = backupNumber === 0 ? '' : '-bak' + (backupNumber === 1 ? '' : backupNumber)
  return `bodytrackerdata-${dataId}-${uploadTimestamp}${tier ? '-' + tier : bakEnding}.btenc`
}
