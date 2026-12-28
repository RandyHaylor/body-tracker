// What a data file on Google Drive is to the data on this device, from the part
// that is readable without a passcode.
//
// device:      { dataId, formerDataIds, salt, formerSalts }  formerSalts: those its data
//              had before the passcode was changed
// driveFile:   { dataId, formerDataIds, salt }
// doesNotOpen: true if the present passcode was tried and the file didn't open
//
// Returns:
//   'sameData'                 may be merged without a question, once it has opened
//   'damagedFile'              the known salt, but it doesn't open
//   'passcodeChangedHere'      still saved with a former passcode of this device
//   'passcodeChangedElsewhere' another device changed the passcode
//   'restoredElsewhere'        another device went back to a backup
//   'restoredHere'             Drive still has the data from before the restore
//   'otherData'                nothing in common
//   'unknown'                  something is missing or contradictory: never merge
//                              and never overwrite
//
// Until the file has opened, its readable part is only a claim: anyone with the
// Drive account could have changed it.

const checkIsText = (value) => typeof value === 'string' && value !== ''

function checkIsReadable(dataDescription) {
  return Boolean(dataDescription) && checkIsText(dataDescription.dataId) && checkIsText(dataDescription.salt)
    && Array.isArray(dataDescription.formerDataIds) && dataDescription.formerDataIds.every(checkIsText)
    && !dataDescription.formerDataIds.includes(dataDescription.dataId)
}

export function recognizeDriveFileSituation({ device, driveFile, doesNotOpen = false } = {}) {
  if (!checkIsReadable(device) || !checkIsReadable(driveFile)) return 'unknown'

  if (driveFile.dataId === device.dataId) {
    if (driveFile.salt === device.salt) {
      if (doesNotOpen === true) return 'damagedFile'
      return doesNotOpen === false ? 'sameData' : 'unknown'
    }
    return (device.formerSalts || []).includes(driveFile.salt) ? 'passcodeChangedHere' : 'passcodeChangedElsewhere'
  }

  const wasRestoredElsewhere = driveFile.formerDataIds.includes(device.dataId)
  const wasRestoredHere = device.formerDataIds.includes(driveFile.dataId)
  if (wasRestoredElsewhere && wasRestoredHere) return 'unknown'
  if (wasRestoredElsewhere) return 'restoredElsewhere'
  if (wasRestoredHere) return 'restoredHere'
  return 'otherData'
}
