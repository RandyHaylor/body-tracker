// What this device knows about its sync with Google Drive, with all fields:
//   fileId              the file in use
//   uploadTimestamps    the latest ten uploads whose content this device has: its own, and
//                       those it downloaded or merged. Newest first
//   contentOnDrive      { uploadTimestamp, contentMark } of the file as this device last
//                       saw it, see readDriveFileDescription.js
//   recordOnDrive       the iv of the stored record that is on Drive. With another one
//                       stored, this device has changes
//   lastSyncTimestamp   when this device was last in step with Drive
//   formerSalts         the salts its data had before, from former passcodes
//   replacementAgreed   null, or { contentMark, keepsCopy }: the user agreed that the file
//                       on Drive with this content is replaced
//   backupsAreDue       the backups on Drive are to be sorted by the schedule
//   filesToOffer        IDs of files on Drive that were not chosen as the file in use. The
//                       user is asked for each whether it is merged
//   storedState: as stored, or undefined

export function completeDriveSyncState(storedState) {
  return {
    fileId: null, uploadTimestamps: [], contentOnDrive: null, recordOnDrive: null, lastSyncTimestamp: null, formerSalts: [], replacementAgreed: null,
    backupsAreDue: false, filesToOffer: [], ...storedState
  }
}
