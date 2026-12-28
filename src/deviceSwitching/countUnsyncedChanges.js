// How many entries, topics, periods and deletions of this device were never on Google
// Drive, to tell the user before they are given up.
//   lastSyncTimestamp: from the drive sync state. Without it, everything counts

export function countUnsyncedChanges(userData, lastSyncTimestamp) {
  const checkIsNew = (changeTime) => !lastSyncTimestamp || changeTime > lastSyncTimestamp
  const changedRecords = [
    ...(userData.userTopics || []), ...(userData.userEntries || []), ...(userData.cycleEntries || []),
    ...(userData.userCycles || []).flatMap((oneCycle) => oneCycle.periods || [])
  ].filter((oneRecord) => oneRecord.changed && checkIsNew(oneRecord.changed))
  return changedRecords.length + (userData.deletedRecords || []).filter((oneRecord) => checkIsNew(oneRecord.deletedAt)).length
}
