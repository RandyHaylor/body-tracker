// Downloads the active file, finds out what it is to the data on this device, and opens
// it if this device's passcode is the right one. Changes nothing. Returns
//   null                                     try again: it changed or arrived damaged
//   { situation, driveFile, driveData }      see recognizeDriveFileSituation.js, and
//                                            'otherVersion'. driveData only if it opened.
//                                            driveFile: the description, its record, its
//                                            uploadTimestamp, and the uploadTimestamps
//                                            that are in it, its own included

import { downloadDriveFile } from '../googleDrive/downloadDriveFile.js'
import { getEncryptedUserDataSessionPasscode } from '../persistence/getEncryptedUserDataSessionPasscode.js'
import { openEncryptedRecord } from '../persistence/openEncryptedRecord.js'
import { parseDataFileText } from '../persistence/parseDataFileText.js'
import { combineUploadTimestamps } from './combineUploadTimestamps.js'
import { decryptUploadTimestamps } from './decryptUploadTimestamps.js'
import { readDataFileNameParts } from './readDataFileNameParts.js'
import { recognizeDriveFileSituation } from './recognizeDriveFileSituation.js'

async function openIfPossible(encryptedRecord) {
  try {
    return await openEncryptedRecord(encryptedRecord, getEncryptedUserDataSessionPasscode())
  } catch (openingError) {
    // Any other reason says nothing about the file.
    if (openingError.code === 'WRONG_PIN' || openingError.code === 'CORRUPTED_DATA') return null
    throw openingError
  }
}

export async function compareWithActiveDriveFile(accessToken, activeFile, { storedRecord, formerSalts }) {
  const fileText = await downloadDriveFile(accessToken, activeFile)
  if (fileText === null) return null
  const parsedFile = parseDataFileText(fileText)
  if (parsedFile.kind === 'otherVersion') return { situation: 'otherVersion', driveFile: activeFile }
  if (parsedFile.kind !== 'dataFile') return { situation: 'damagedFile', driveFile: activeFile }

  const { record, encryptedTimestamps } = parsedFile
  const uploadTimestamp = parsedFile.uploadTimestamp ?? readDataFileNameParts(activeFile).uploadTimestamp
  const driveData = await openIfPossible(record)
  const formerTimestamps = driveData ? await decryptUploadTimestamps(encryptedTimestamps, record, getEncryptedUserDataSessionPasscode()) : []
  const driveFile = { ...activeFile, record, uploadTimestamp, uploadTimestamps: combineUploadTimestamps([uploadTimestamp], formerTimestamps) }
  const situation = recognizeDriveFileSituation({
    device: { dataId: storedRecord.dataId, formerDataIds: storedRecord.formerDataIds, salt: storedRecord.salt, formerSalts },
    driveFile: parsedFile.record,
    doesNotOpen: driveData === null
  })
  // Nothing is merged without a question if the two contradict each other.
  return { situation: situation === 'unknown' ? 'otherData' : situation, driveFile, driveData }
}
