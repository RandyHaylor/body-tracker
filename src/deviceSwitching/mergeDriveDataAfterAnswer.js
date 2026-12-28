// The user wants the data on Google Drive merged with the data on this device, or gave
// the passcode that was needed for it. Which one is the base follows from the
// situation (see recognizeDriveFileSituation.js):
//   passcodeChangedElsewhere  the same data. The new passcode counts here too
//   passcodeChangedHere       the same data. This device's new passcode stays
//   restoredHere              this device's restored data is the base
//   otherData, restoredElsewhere  the data on Drive is the base, with its passcode
//   comparison: see compareWithActiveDriveFile.js, with driveData
//   drivePasscode: opened driveData
// Returns false if the data on this device was replaced meanwhile.

import { mergeDriveDataIntoStoredData } from './mergeDriveDataIntoStoredData.js'

export function mergeDriveDataAfterAnswer({ situation, driveFile, driveData, storedRecord }, drivePasscode, onDataStored) {
  const isDriveTheBase = situation === 'otherData' || situation === 'restoredElsewhere'
  return mergeDriveDataIntoStoredData(driveData, driveFile, {
    base: isDriveTheBase ? 'drive' : 'device',
    takesPasscode: situation === 'passcodeChangedElsewhere',
    drivePasscode, expectedRecord: storedRecord, onDataStored
  })
}
